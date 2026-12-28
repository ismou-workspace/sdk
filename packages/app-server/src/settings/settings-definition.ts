import type {
  Locale,
  SettingsActionCall,
  SettingsForm,
  SettingsItemRef,
  SettingsListPage,
  SettingsOption,
  SettingsOverview,
  SettingsPage,
  SettingsResult,
  SettingsValue,
  SettingsValues,
} from '@ismou-workspace/contracts';

/* How an app declares its settings (see docs/architecture/settings.md). */

export interface SettingsCall {
  accountId: string;
  locale: Locale;
  /** What the page is about (`?of=`): the app checks it is the account's, each time. */
  of: string | undefined;
  /** The pieces the core draws. */
  vocabulary: number;
  /** The account administers the platform's apps: what an account's page may offer them. */
  administrator?: boolean;
}

export interface SettingsFieldCall extends SettingsCall {
  value: SettingsValue;
  /** The item of a list the field belongs to. */
  item: string | undefined;
}

export interface SettingsActionContext extends SettingsCall {
  item: string | undefined;
  pick: SettingsActionCall['pick'];
  input: SettingsValues;
  files: Record<string, File>;
}

export interface SettingsListQuery {
  query?: string | undefined;
  filter?: string | undefined;
  cursor?: string | undefined;
}

type Answer<T> = T | Promise<T>;

export interface SettingsPageDefinition {
  page(call: SettingsCall): Answer<SettingsPage>;
  /** By field id; `<list>/<field>` for the field of a list's items. */
  fields?: Record<string, (call: SettingsFieldCall) => Answer<void>>;
  /** Instead of `fields`, for a page whose values only make sense together. */
  save?: (
    call: SettingsCall & { values: SettingsValues; item: SettingsItemRef | undefined },
  ) => Answer<void>;
  lists?: Record<string, (call: SettingsCall & SettingsListQuery) => Answer<SettingsListPage>>;
  orders?: Record<string, (call: SettingsCall & { items: string[] }) => Answer<void>>;
  /** Fields with `search: true`, of the page or of an action's form. */
  options?: Record<
    string,
    (call: SettingsCall & { query: string; form: string | undefined }) => Answer<SettingsOption[]>
  >;
}

export type SettingsActionRun = (call: SettingsActionContext) => Answer<SettingsResult | Response>;

/**
 * An action. With `password`, it runs only once the core has checked the account's Ismou
 * password, and every piece offering it asks for it: said here, never on a page.
 *
 * With `step`, a form it answered may have other fields than the one the page offers: `step`
 * gives the form a call submits when it is a later step, and the input is checked against it
 * instead. It reads a call not checked yet, so only to tell the steps apart; `run` must tell
 * them apart the same way.
 */
export type SettingsActionDefinition =
  | SettingsActionRun
  | {
      password?: true;
      step?: (call: SettingsActionContext) => Answer<SettingsForm | undefined>;
      run: SettingsActionRun;
    };

export interface SettingsDefinition {
  overview(call: SettingsCall): Answer<SettingsOverview>;
  /** `main` at least. */
  pages: Record<string, SettingsPageDefinition>;
  /** By action id: they are the same on every page. */
  actions?: Record<string, SettingsActionDefinition>;
}
