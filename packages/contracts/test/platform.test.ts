import { describe, expect, it } from 'vitest';
import manifest from '../package.json' with { type: 'json' };
import { PLATFORM_VERSION } from '../src/platform.ts';

describe('PLATFORM_VERSION', () => {
  it("is this package's version: what the core and the apps speak", () => {
    expect(PLATFORM_VERSION).toBe(manifest.version);
  });
});
