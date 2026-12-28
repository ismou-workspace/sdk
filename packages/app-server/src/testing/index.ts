/* Test helpers for apps and for this package: never write the platform tables by hand. */
export { checkSettings } from './check-settings.ts';
export {
  createTestAppSession,
  createTestNativeSession,
  type TestAppSessionOptions,
} from './platform-fixtures.ts';
export {
  type AccountDataTokenOptions,
  createTestCore,
  type HandlerTokenOptions,
  type NativeSessionCodeOptions,
  type ProviderTokenOptions,
  type SettingsTokenOptions,
  type TestCore,
  type TestCoreOptions,
} from './test-core.ts';
