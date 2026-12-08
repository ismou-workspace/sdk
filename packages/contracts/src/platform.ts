/**
 * The platform's version: this package's own (`pnpm bump` writes it, a test checks it). This
 * package is everything the core and the apps say to each other, so its version is the
 * protocol's: a core and an app each speak the one they were built with, and the core runs an
 * app when `platformCompatibility` says so. The core's own releases don't matter to the apps.
 */
export const PLATFORM_VERSION = '0.8.1';
