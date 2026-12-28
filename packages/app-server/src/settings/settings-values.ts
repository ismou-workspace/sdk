import {
  EntityRefSchema,
  type Locale,
  type SettingsField,
  type SettingsValue,
  TintSchema,
} from '@ismou-workspace/contracts';

/* What the platform itself says of a setting, and what it refuses before the app is asked. */

export const SETTINGS_MESSAGES = {
  en: {
    refused: 'This value can’t be used.',
    required: 'This is needed.',
    unknown: 'This can’t be changed.',
    tooShort: 'This is too short.',
    tooLong: 'This is too long.',
    tooSmall: 'This is too small.',
    tooLarge: 'This is too large.',
    tooFew: 'Pick more.',
    tooMany: 'This is too many.',
    changed: 'This page changed meanwhile.',
    unavailable: 'Not available for now.',
    password: 'This needs your password.',
  },
  fr: {
    refused: 'Cette valeur ne convient pas.',
    required: 'Il faut le remplir.',
    unknown: 'Impossible de modifier ceci.',
    tooShort: 'C’est trop court.',
    tooLong: 'C’est trop long.',
    tooSmall: 'C’est trop petit.',
    tooLarge: 'C’est trop grand.',
    tooFew: 'Choisissez-en davantage.',
    tooMany: 'Il y en a trop.',
    changed: 'Cette page a changé entre-temps.',
    unavailable: 'Indisponible pour le moment.',
    password: 'Votre mot de passe est nécessaire.',
  },
} satisfies Record<Locale, Record<string, string>>;

type Refusal = keyof (typeof SETTINGS_MESSAGES)['en'];

const DATE_PATTERNS = {
  day: /^\d{4}-\d{2}-\d{2}$/,
  time: /^\d{2}:\d{2}$/,
  datetime: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/,
};

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isAccountId = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

const isEmpty = (value: SettingsValue) =>
  value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** Why `field` can't hold `value`; `undefined` when it can, as far as the field says. */
export function refusalOf(field: SettingsField, value: SettingsValue): Refusal | undefined {
  if (field.kind === 'unsupported' || field.kind === 'info' || field.kind === 'file') {
    return 'unknown';
  }
  if (isEmpty(value) && field.required) return 'required';
  switch (field.kind) {
    case 'toggle':
      return typeof value === 'boolean' ? undefined : 'refused';
    case 'choice': {
      if (value === null) return;
      if (typeof value !== 'string') return 'refused';
      // Searched options are too many to be here: the app checks what was picked.
      return field.search || field.options.some((option) => option.value === value)
        ? undefined
        : 'refused';
    }
    case 'choices': {
      if (!isStrings(value)) return 'refused';
      const allowed = new Set(field.options.map((option) => option.value));
      if (!field.search && !value.every((item) => allowed.has(item))) return 'refused';
      if (field.min !== undefined && value.length < field.min) return 'tooFew';
      if (field.max !== undefined && value.length > field.max) return 'tooMany';
      return;
    }
    case 'text': {
      if (typeof value !== 'string') return 'refused';
      if (field.minLength !== undefined && value && value.length < field.minLength) {
        return 'tooShort';
      }
      return field.maxLength !== undefined && value.length > field.maxLength
        ? 'tooLong'
        : undefined;
    }
    case 'number': {
      if (value === null) return;
      if (typeof value !== 'number' || !Number.isFinite(value)) return 'refused';
      if (field.min !== undefined && value < field.min) return 'tooSmall';
      return field.max !== undefined && value > field.max ? 'tooLarge' : undefined;
    }
    case 'date': {
      if (value === null) return;
      if (typeof value !== 'string' || !DATE_PATTERNS[field.precision].test(value)) {
        return 'refused';
      }
      // Instants compare as such, whatever their offsets; days and times as they are written.
      const order = (text: string) => (field.precision === 'datetime' ? Date.parse(text) : text);
      if (field.min !== undefined && order(value) < order(field.min)) return 'tooSmall';
      return field.max !== undefined && order(value) > order(field.max) ? 'tooLarge' : undefined;
    }
    case 'texts': {
      if (!isStrings(value)) return 'refused';
      return field.max !== undefined && value.length > field.max ? 'tooMany' : undefined;
    }
    case 'secret': {
      if (value === null) return;
      if (typeof value !== 'string') return 'refused';
      return field.minLength !== undefined && value.length < field.minLength
        ? 'tooShort'
        : undefined;
    }
    case 'color':
      return value === null || TintSchema.safeParse(value).success ? undefined : 'refused';
    case 'account': {
      if (!isStrings(value) || !value.every(isAccountId)) return 'refused';
      return !field.multiple && value.length > 1 ? 'tooMany' : undefined;
    }
    case 'entity': {
      const refs = EntityRefSchema.array().safeParse(value);
      if (!refs.success || refs.data.some((ref) => ref.type !== field.type)) return 'refused';
      return !field.multiple && refs.data.length > 1 ? 'tooMany' : undefined;
    }
    // Which apps there are, the core knows: it refuses another before passing the change on.
    case 'app':
      return value === null || typeof value === 'string' ? undefined : 'refused';
  }
}
