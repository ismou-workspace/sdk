import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  appUrlVariable,
  originVariable,
  parseEnvironment,
  portVariable,
  webRootVariable,
} from '../src/environment.ts';

const schema = z.object({
  PORT: portVariable(4100),
  WEB_ROOT: webRootVariable('./web'),
  CORE_URL: originVariable(),
  APP_URL: appUrlVariable(),
});
const valid = { CORE_URL: 'http://localhost:4000/', APP_URL: 'https://Drive.Example.com/' };

describe('parseEnvironment', () => {
  it('applies defaults and normalizes URLs', () => {
    expect(parseEnvironment(schema, valid)).toEqual({
      PORT: 4100,
      WEB_ROOT: './web',
      CORE_URL: 'http://localhost:4000',
      APP_URL: 'https://drive.example.com',
    });
  });

  it('refuses an app URL that is a path of another origin', () => {
    expect(() =>
      parseEnvironment(schema, { ...valid, APP_URL: 'https://example.com/drive' }),
    ).toThrow('must be an origin');
  });

  it('reads a port from text, within range only', () => {
    expect(parseEnvironment(schema, { ...valid, PORT: '8080' }).PORT).toBe(8080);
    for (const PORT of ['0', '65536', '80.5', 'abc']) {
      expect(() => parseEnvironment(schema, { ...valid, PORT })).toThrow('Invalid environment');
    }
  });

  it('takes an empty WEB_ROOT as none', () => {
    expect(parseEnvironment(schema, { ...valid, WEB_ROOT: '' }).WEB_ROOT).toBeUndefined();
  });

  it('refuses a URL that is no http(s) origin, naming the variable', () => {
    expect(() => parseEnvironment(schema, { ...valid, CORE_URL: 'ftp://core' })).toThrow(
      /CORE_URL/,
    );
    expect(() => parseEnvironment(schema, { ...valid, APP_URL: 'https://x.com/?q=1' })).toThrow(
      /APP_URL/,
    );
    expect(() => parseEnvironment(schema, {})).toThrow(/CORE_URL/);
  });
});
