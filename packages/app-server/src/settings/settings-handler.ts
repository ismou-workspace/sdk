import {
  type Locale,
  type SettingsAction,
  type SettingsActionCall,
  type SettingsField,
  type SettingsForm,
  type SettingsItemRef,
  type SettingsListItem,
  type SettingsListPage,
  type SettingsOption,
  type SettingsOverview,
  type SettingsPage,
  type SettingsPatch,
  type SettingsResult,
  type SettingsScope,
  type SettingsValue,
  settingsWhenHolds,
} from '@ismou-workspace/contracts';
import { createSilentLogger, FieldError, type Logger } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import type {
  SettingsCall,
  SettingsDefinition,
  SettingsListQuery,
  SettingsPageDefinition,
} from './settings-definition.ts';
import {
  mapActions,
  mapBlocks,
  mapForm,
  mapItem,
  mapPage,
  type PiecePlace,
  type PieceVisitor,
} from './settings-pieces.ts';
import { refusalOf, SETTINGS_MESSAGES } from './settings-values.ts';

/** How far a list is read to find the item a change names. */
const MAX_LIST_PAGES = 50;

export interface SettingsHandlerOptions {
  logger?: Logger;
  /** A piece without its handler throws, else is logged and sent disabled. Not in production. */
  strict?: boolean;
}

/** `Object.hasOwn` first: a page named `constructor` is no page. */
const own = <Value>(record: Record<string, Value> | undefined, name: string): Value | undefined =>
  record && Object.hasOwn(record, name) ? record[name] : undefined;

const notFound = () => new HTTPException(404, { message: 'Not found.' });

const fieldKey = (id: string, place: PiecePlace) => (place.in ? `${place.in.list}/${id}` : id);

const needsPassword = (definition: SettingsDefinition, id: string): boolean => {
  const action = own(definition.actions, id);
  return typeof action === 'object' && action.password === true;
};

/**
 * The action as its declaration has it: asking for the password when it needs it. A piece asking
 * on its own would promise a protection nothing gives: it is reported as missing its handler.
 */
function withPassword(
  definition: SettingsDefinition,
  action: SettingsAction,
  disabled: string,
  missing: (piece: string) => void,
): SettingsAction {
  if (action.to) return action;
  if (needsPassword(definition, action.id)) return { ...action, password: true };
  if (!action.password) return action;
  missing(`password of "${action.id}"`);
  return { ...action, disabled };
}

/** Marks what no code answers for, so the page never offers what would fail. */
function answeredOnly(
  definition: SettingsDefinition,
  page: SettingsPageDefinition,
  locale: Locale,
  missing: (piece: string) => void,
): PieceVisitor {
  const disabled = SETTINGS_MESSAGES[locale].unavailable;
  return {
    field(field, place) {
      if (field.kind === 'unsupported') return field;
      const searched = 'search' in field && field.search && !own(page.options, field.id);
      const unsaved =
        !place.form &&
        field.kind !== 'info' &&
        !page.save &&
        !own(page.fields, fieldKey(field.id, place));
      if (!searched && !unsaved) return field;
      missing(`${searched ? 'options' : 'field'} "${fieldKey(field.id, place)}"`);
      return { ...field, disabled };
    },
    action(action) {
      if (action.to || own(definition.actions, action.id)) {
        return withPassword(definition, action, disabled, missing);
      }
      missing(`action "${action.id}"`);
      return { ...action, disabled };
    },
    list(list) {
      const { search, filters, cursor, reorder, ...plain } = list;
      let answered = list;
      if ((search || filters || cursor) && !own(page.lists, list.id)) {
        missing(`list "${list.id}"`);
        answered = { ...plain, ...(reorder && { reorder }) };
      }
      if (reorder && !own(page.orders, list.id)) {
        missing(`order of "${list.id}"`);
        const { reorder: _reorder, ...fixed } = answered;
        answered = fixed;
      }
      return answered;
    },
  };
}

/** The fields of the page, or of one item of a list, by id. */
function fieldsOf(page: SettingsPage, item: SettingsItemRef | undefined) {
  const found = new Map<string, SettingsField>();
  mapPage(page, {
    field(field, place) {
      const here = !place.form && place.in?.list === item?.list && place.in?.item === item?.item;
      if (here && field.kind !== 'unsupported' && !found.has(field.id)) found.set(field.id, field);
      return field;
    },
  });
  return found;
}

/** The action of this id the page offers, on an item of a list or on the page itself. */
function actionOf(page: SettingsPage, id: string, item: SettingsItemRef | undefined) {
  let found: SettingsAction | undefined;
  mapPage(page, {
    action(action, place) {
      if (action.id === id && place.in?.list === item?.list && place.in?.item === item?.item) {
        found ??= action;
      }
      return action;
    },
  });
  return found;
}

/** The form the page offers for this call: the action's own, or the one of the choice made. */
function offeredForm(action: SettingsAction, pick: string | undefined) {
  if (!action.pick) return action.form;
  const form = action.pick.find(({ id }) => id === pick)?.form;
  if (!form) throw new HTTPException(400, { message: 'Expected a choice.' });
  return form;
}

/** Refuses the input that the form it is submitted from doesn't allow. */
function checkInput(
  form: SettingsForm | undefined,
  input: SettingsActionCall['input'],
  files: Record<string, File>,
  locale: Locale,
) {
  const fields: { field: Exclude<SettingsField, { kind: 'unsupported' }>; place: PiecePlace }[] =
    [];
  mapBlocks(form?.blocks ?? [], {
    field(field, place) {
      if (field.kind !== 'unsupported') fields.push({ field, place });
      return field;
    },
  });

  const values: Record<string, SettingsValue | undefined> = {};
  for (const { field } of fields) if ('value' in field) values[field.id] = field.value;
  Object.assign(values, input);

  const messages = SETTINGS_MESSAGES[locale];
  const errors: Record<string, string> = {};
  const expected = new Set<string>();
  for (const { field, place } of fields) {
    expected.add(field.id);
    if (field.kind === 'info' || !place.when.every((when) => settingsWhenHolds(when, values))) {
      continue;
    }
    if (field.kind === 'file') {
      const file = own(files, field.id);
      if (!file && field.required) errors[field.id] = messages.required;
      else if (file && field.maxBytes !== undefined && file.size > field.maxBytes) {
        errors[field.id] = messages.tooLarge;
      }
      continue;
    }
    const value = own(input, field.id);
    if (value === undefined) {
      // A secret kept already isn't typed again.
      if (field.required && !(field.kind === 'secret' && field.set)) {
        errors[field.id] = messages.required;
      }
      continue;
    }
    const refusal = field.disabled ? 'unknown' : refusalOf(field, value);
    if (refusal) errors[field.id] = field.disabled ?? messages[refusal];
  }
  if (form) {
    for (const id of Object.keys(input)) if (!expected.has(id)) errors[id] = messages.unknown;
  }
  if (Object.keys(errors).length > 0) throw new FieldError(errors);
}

/**
 * The routes of one set of definitions, given calls already checked: an app's platform puts them
 * behind the core's tokens, and the core uses it in process for its own settings.
 */
export function createSettingsHandler(
  definitions: Partial<Record<SettingsScope, SettingsDefinition>>,
  {
    logger = createSilentLogger(),
    strict = process.env.NODE_ENV !== 'production',
  }: SettingsHandlerOptions = {},
) {
  function definitionOf(scope: SettingsScope): SettingsDefinition {
    const definition = definitions[scope];
    if (!definition) throw notFound();
    return definition;
  }

  function pageOf(scope: SettingsScope, name: string) {
    const definition = definitionOf(scope);
    const page = own(definition.pages, name);
    if (!page) throw notFound();
    return { definition, page };
  }

  function report(scope: SettingsScope, page: string | undefined, piece: string) {
    const where = page ? `page "${page}"` : 'answer';
    const message = `The ${scope} settings ${where} has no handler for the ${piece}.`;
    if (strict) throw new Error(message);
    logger.error({ scope, page }, message);
  }

  function visitorOf(scope: SettingsScope, name: string, locale: Locale): PieceVisitor {
    const { definition, page } = pageOf(scope, name);
    return answeredOnly(definition, page, locale, (piece) => report(scope, name, piece));
  }

  /** The actions an action's own answer offers ask for the password as a page's do. */
  function markResult(
    scope: SettingsScope,
    locale: Locale,
    result: SettingsResult,
  ): SettingsResult {
    const definition = definitionOf(scope);
    const visitor: PieceVisitor = {
      action: (action) =>
        withPassword(definition, action, SETTINGS_MESSAGES[locale].unavailable, (piece) =>
          report(scope, undefined, piece),
        ),
    };
    const { form, reveal } = result;
    return {
      ...result,
      ...(form && { form: mapForm(form, visitor) }),
      ...(reveal?.actions && {
        reveal: { ...reveal, actions: mapActions(reveal.actions, visitor) },
      }),
    };
  }

  async function readPage(scope: SettingsScope, name: string, call: SettingsCall) {
    const page = await pageOf(scope, name).page.page(call);
    return mapPage(page, visitorOf(scope, name, call.locale));
  }

  async function readList(
    scope: SettingsScope,
    name: string,
    list: string,
    call: SettingsCall,
    query: SettingsListQuery,
  ): Promise<SettingsListPage> {
    const handler = own(pageOf(scope, name).page.lists, list);
    if (!handler) throw notFound();
    const answer = await handler({ ...call, ...query });
    const visitor = visitorOf(scope, name, call.locale);
    return { ...answer, items: answer.items.map((item) => mapItem(item, list, visitor)) };
  }

  /** The page, holding the item named even when it lies further down its list. */
  async function withItem(
    scope: SettingsScope,
    name: string,
    call: SettingsCall,
    page: SettingsPage,
    ref: SettingsItemRef,
  ): Promise<SettingsPage> {
    let list: { items: SettingsListItem[]; cursor?: string | undefined } | undefined;
    mapPage(page, {
      list(block) {
        if (block.id === ref.list) list ??= block;
        return block;
      },
    });
    for (let read = 0; list && read < MAX_LIST_PAGES; read += 1) {
      const item = list.items.find(({ id }) => id === ref.item);
      if (item) {
        return { title: page.title, blocks: [{ block: 'list', id: ref.list, items: [item] }] };
      }
      if (!list.cursor) break;
      list = await readList(scope, name, ref.list, call, { cursor: list.cursor });
    }
    throw notFound();
  }

  /** The action as some page offers it now: the main one first, the others until one does. */
  async function offeredAction(
    scope: SettingsScope,
    id: string,
    call: SettingsCall,
    item: SettingsItemRef | undefined,
  ): Promise<SettingsAction | undefined> {
    const names = Object.keys(definitionOf(scope).pages);
    for (const name of ['main', ...names.filter((other) => other !== 'main')]) {
      if (!names.includes(name)) continue;
      try {
        let page = await readPage(scope, name, call);
        if (item) page = await withItem(scope, name, call, page, item);
        const action = actionOf(page, id, item);
        if (action) return action;
      } catch (error) {
        // A page about something (`of`) that this call isn't about.
        if (!(error instanceof HTTPException)) throw error;
      }
    }
    return undefined;
  }

  return {
    async overview(scope: SettingsScope, call: SettingsCall): Promise<SettingsOverview> {
      return definitionOf(scope).overview(call);
    },

    page: readPage,

    /** Taken whole or not at all: nothing is handled before every value is checked. */
    async save(
      scope: SettingsScope,
      name: string,
      call: SettingsCall,
      patch: SettingsPatch,
    ): Promise<SettingsPage> {
      const { page: definition } = pageOf(scope, name);
      const messages = SETTINGS_MESSAGES[call.locale];
      let page = await readPage(scope, name, call);
      if (patch.revision !== undefined && patch.revision !== page.revision) {
        throw new HTTPException(409, { message: messages.changed });
      }
      if (patch.in) page = await withItem(scope, name, call, page, patch.in);

      const fields = fieldsOf(page, patch.in);
      const errors: Record<string, string> = {};
      for (const [id, value] of Object.entries(patch.values)) {
        const field = fields.get(id);
        if (!field || field.kind === 'unsupported') errors[id] = messages.unknown;
        else if (field.disabled) errors[id] = field.disabled;
        else {
          const refusal = refusalOf(field, value);
          if (refusal) errors[id] = messages[refusal];
        }
      }
      if (Object.keys(errors).length > 0) throw new FieldError(errors);

      if (definition.save) {
        await definition.save({ ...call, values: patch.values, item: patch.in });
      } else {
        for (const [id, value] of Object.entries(patch.values)) {
          const key = patch.in ? `${patch.in.list}/${id}` : id;
          await own(definition.fields, key)?.({ ...call, value, item: patch.in?.item });
        }
      }
      return readPage(scope, name, call);
    },

    list: readList,

    async reorder(
      scope: SettingsScope,
      name: string,
      list: string,
      call: SettingsCall,
      items: string[],
    ): Promise<SettingsPage> {
      const handler = own(pageOf(scope, name).page.orders, list);
      if (!handler) throw notFound();
      await handler({ ...call, items });
      return readPage(scope, name, call);
    },

    async options(
      scope: SettingsScope,
      name: string,
      field: string,
      call: SettingsCall,
      query: string,
      form?: string,
    ): Promise<SettingsOption[]> {
      const handler = own(pageOf(scope, name).page.options, field);
      if (!handler) throw notFound();
      return handler({ ...call, query, form });
    },

    /**
     * Runs an action. `passwordChecked` is what the core vouches for: that it checked the
     * account's password for this very call. An action declared to need it is refused without,
     * whatever the call says.
     */
    async act(
      scope: SettingsScope,
      action: string,
      call: SettingsCall,
      body: SettingsActionCall,
      files: Record<string, File>,
      passwordChecked: boolean,
    ): Promise<SettingsResult | Response> {
      const declared = own(definitionOf(scope).actions, action);
      if (!declared) throw notFound();
      if (needsPassword(definitionOf(scope), action) && !passwordChecked) {
        throw new HTTPException(403, { message: SETTINGS_MESSAGES[call.locale].password });
      }
      const run = typeof declared === 'function' ? declared : declared.run;
      const context = {
        ...call,
        item: body.in?.item,
        pick: body.pick,
        input: body.input,
        files,
      };
      // One no page offers (only a form answered holds it) is its handler's to decide.
      const offered = await offeredAction(scope, action, call, body.in);
      if (offered?.disabled) throw new HTTPException(409, { message: offered.disabled });
      const later = typeof declared === 'function' ? undefined : await declared.step?.(context);
      const form = later ?? (offered && offeredForm(offered, body.pick));
      if (later || offered) checkInput(form, body.input, files, call.locale);
      const result = await run(context);
      return result instanceof Response ? result : markResult(scope, call.locale, result);
    },
  };
}

export type SettingsHandler = ReturnType<typeof createSettingsHandler>;
