import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { faceSvg } from '../../src/brand/face.ts';

const print = (svg: string) => createHash('sha256').update(svg).digest('hex').slice(0, 12);

describe('a generated face', () => {
  it('is the same everywhere for one seed', () => {
    const seeds = ['Camille', 'Mamie Odile', 'Nadia', 'Tom', 'Éloïse', '7f3a9c'];
    expect(seeds.map((seed) => print(faceSvg(seed)))).toMatchInlineSnapshot(`
      [
        "f702b1f872cd",
        "1826df79bdf1",
        "153a3b68f08d",
        "ba007d03284c",
        "5199ddd283ae",
        "11570eb2e732",
      ]
    `);
  });

  it('reads a name however it was typed', () => {
    expect(faceSvg('  Éloïse '.normalize('NFD'))).toBe(faceSvg('Éloïse'));
    expect(faceSvg('Tom')).not.toBe(faceSvg('Nadia'));
  });

  it('takes a ground’s tint without changing its pills', () => {
    const pills = (svg: string) => svg.match(/<rect x[^>]*>/g);
    const tinted = faceSvg('Tom', { tint: 'coral', size: 64 });
    expect(tinted).toContain(
      'width="64" height="64"><rect width="100" height="100" fill="#FFD6D6"',
    );
    expect(pills(tinted)).toEqual(pills(faceSvg('Tom')));
  });
});
