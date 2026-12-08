/* Test helpers for apps and for this package: never write the platform tables by hand. */
export {
  createTestAppSession,
  createTestNativeSession,
  type TestAppSessionOptions,
} from './platform-fixtures.ts';
export {
  createTestCore,
  type HandlerTokenOptions,
  type NativeSessionCodeOptions,
  type ProviderTokenOptions,
  type TestCore,
  type TestCoreOptions,
} from './test-core.ts';
