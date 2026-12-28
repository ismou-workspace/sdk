import {
  type SettingsPage,
  SettingsPageSchema,
  type SettingsScope,
} from '@ismou-workspace/contracts';
import type { SettingsCall, SettingsDefinition } from '../settings/settings-definition.ts';
import { createSettingsHandler } from '../settings/settings-handler.ts';

/**
 * Walks pages of a settings definition as the platform serves them: throws when one is badly
 * formed, or offers a field, an action or a list no handler answers for.
 */
export async function checkSettings(
  definition: SettingsDefinition,
  call: SettingsCall,
  {
    scope = 'account',
    pages = Object.keys(definition.pages),
  }: { scope?: SettingsScope; pages?: readonly string[] } = {},
): Promise<SettingsPage[]> {
  const handler = createSettingsHandler({ [scope]: definition }, { strict: true });
  const checked: SettingsPage[] = [];
  for (const name of pages) {
    checked.push(SettingsPageSchema.parse(await handler.page(scope, name, call)));
  }
  return checked;
}
