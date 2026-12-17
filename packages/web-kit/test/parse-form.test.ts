import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseForm } from '../src/parse-form.ts';

const RegistrationSchema = z.object({
  email: z.email(),
  password: z.string().min(10),
});

describe('parseForm', () => {
  it('returns the parsed data', () => {
    const result = parseForm(RegistrationSchema, {
      email: 'ada@example.com',
      password: '0123456789',
    });

    expect(result).toEqual({
      success: true,
      data: { email: 'ada@example.com', password: '0123456789' },
    });
  });

  it('keeps one message per invalid field, preferring the given ones', () => {
    const result = parseForm(
      RegistrationSchema,
      { email: 'nope', password: 'short' },
      { password: 'Use at least 10 characters.' },
    );

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors.password).toBe('Use at least 10 characters.');
    expect(result.fieldErrors.email).toEqual(expect.any(String));
  });

  it('keeps the first issue of a field with several', () => {
    const schema = z.object({
      password: z.string().min(10, 'Too short.').regex(/\d/, 'No digit.'),
    });

    expect(parseForm(schema, { password: 'short' })).toEqual({
      success: false,
      fieldErrors: { password: 'Too short.' },
    });
  });

  it('does not take a message for a field that is valid', () => {
    const result = parseForm(
      RegistrationSchema,
      { email: 'nope', password: '0123456789' },
      { password: 'Unused.' },
    );

    if (result.success) throw new Error('expected a failure');
    expect(Object.keys(result.fieldErrors)).toEqual(['email']);
  });
});
