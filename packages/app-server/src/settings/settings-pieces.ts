import type {
  SettingsAction,
  SettingsBlock,
  SettingsField,
  SettingsForm,
  SettingsListItem,
  SettingsPage,
  SettingsWhen,
} from '@ismou-workspace/contracts';

/* Walking what a page holds: its fields, actions and lists, wherever they nest. */

export type SettingsList = Extract<SettingsBlock, { block: 'list' }>;

/** Where a field or an action lies. */
export interface PiecePlace {
  /** In an item of a list. */
  in?: { list: string; item: string } | undefined;
  /** In the form of an action: an input, not a value of the page. */
  form?: boolean;
  /** What must hold for it to show: its own `when` and those of what holds it. */
  when: SettingsWhen[];
}

/** What to do with each piece: what it gives back takes its place. */
export interface PieceVisitor {
  field?: (field: SettingsField, place: PiecePlace) => SettingsField;
  action?: (action: SettingsAction, place: PiecePlace) => SettingsAction;
  list?: (list: SettingsList) => SettingsList;
}

const TOP: PiecePlace = { when: [] };

const inside = (place: PiecePlace, when: SettingsWhen | undefined): PiecePlace =>
  when ? { ...place, when: [...place.when, when] } : place;

export function mapForm(
  form: SettingsForm,
  visitor: PieceVisitor,
  place: PiecePlace = TOP,
): SettingsForm {
  const within: PiecePlace = { ...place, form: true, when: [] };
  return {
    ...form,
    blocks: mapBlocks(form.blocks, visitor, within),
    ...(form.actions && { actions: mapActions(form.actions, visitor, within) }),
  };
}

export function mapActions(
  actions: readonly SettingsAction[],
  visitor: PieceVisitor,
  place: PiecePlace = TOP,
): SettingsAction[] {
  return actions.map((action) => mapAction(action, visitor, place));
}

function mapAction(
  action: SettingsAction,
  visitor: PieceVisitor,
  place: PiecePlace,
): SettingsAction {
  const own = visitor.action?.(action, inside(place, action.when)) ?? action;
  return {
    ...own,
    ...(own.form && { form: mapForm(own.form, visitor, place) }),
    ...(own.pick && {
      pick: own.pick.map((pick) => ({ ...pick, form: mapForm(pick.form, visitor, place) })),
    }),
  };
}

const mapField = (field: SettingsField, visitor: PieceVisitor, place: PiecePlace) =>
  visitor.field?.(field, field.kind === 'unsupported' ? place : inside(place, field.when)) ?? field;

export function mapItem(
  item: SettingsListItem,
  list: string,
  visitor: PieceVisitor,
  place: PiecePlace = TOP,
): SettingsListItem {
  const within: PiecePlace = { ...place, in: { list, item: item.id } };
  return {
    ...item,
    ...(item.field && { field: mapField(item.field, visitor, within) }),
    ...(item.actions && { actions: mapActions(item.actions, visitor, within) }),
    ...(item.details && { details: mapBlocks(item.details, visitor, within) }),
  };
}

export function mapBlocks(
  blocks: readonly SettingsBlock[],
  visitor: PieceVisitor,
  place: PiecePlace = TOP,
): SettingsBlock[] {
  return blocks.map((block) => {
    switch (block.block) {
      case 'section': {
        const within = inside(place, block.when);
        return {
          ...block,
          ...(block.fields && {
            fields: block.fields.map((field) => mapField(field, visitor, within)),
          }),
          ...(block.blocks && { blocks: mapBlocks(block.blocks, visitor, within) }),
          ...(block.actions && { actions: mapActions(block.actions, visitor, within) }),
        };
      }
      case 'list': {
        const within = inside(place, block.when);
        const list = visitor.list?.(block) ?? block;
        return {
          ...list,
          items: list.items.map((item) => mapItem(item, list.id, visitor, within)),
          ...(list.actions && { actions: mapActions(list.actions, visitor, within) }),
        };
      }
      case 'notice':
        return block.action
          ? { ...block, action: mapAction(block.action, visitor, inside(place, block.when)) }
          : block;
      case 'views':
        return {
          ...block,
          views: block.views.map((view) => ({
            ...view,
            blocks: mapBlocks(view.blocks, visitor, place),
          })),
        };
      case 'more':
        return { ...block, blocks: mapBlocks(block.blocks, visitor, place) };
      default:
        return block;
    }
  });
}

export function mapPage(page: SettingsPage, visitor: PieceVisitor): SettingsPage {
  return {
    ...page,
    blocks: mapBlocks(page.blocks, visitor),
    ...(page.actions && { actions: mapActions(page.actions, visitor) }),
  };
}
