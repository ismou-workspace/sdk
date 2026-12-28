import { describe, expect, it } from 'vitest';
import { ProviderEntitySchema } from '../src/entities.ts';
import { WebUrlSchema } from '../src/web-url.ts';

describe('WebUrlSchema', () => {
  it('accepts http and https URLs', () => {
    expect(WebUrlSchema.safeParse('https://calendar.example.com/events/1').success).toBe(true);
    expect(WebUrlSchema.safeParse('http://localhost:5176/').success).toBe(true);
  });

  it('refuses schemes that would run or show in the app rendering the link', () => {
    for (const url of ['javascript:alert(1)', 'data:text/html,<script>', 'file:///etc/passwd']) {
      expect(WebUrlSchema.safeParse(url).success).toBe(false);
    }
  });

  it('guards the links providers answer', () => {
    const entity = {
      id: 'e1',
      parentId: null,
      url: 'javascript:alert(document.cookie)',
      createdAt: null,
      updatedAt: null,
      data: {},
    };
    expect(ProviderEntitySchema.safeParse(entity).success).toBe(false);
  });
});
