/** Every entity shared across the platform. Adding one here forces translations to follow. */
export const ENTITY_NAMES = ['account', 'app'] as const;

export type EntityName = (typeof ENTITY_NAMES)[number];
