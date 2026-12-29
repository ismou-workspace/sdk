import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { faceSvg } from '../../src/brand/face.ts';

const print = (svg: string) => createHash('sha256').update(svg).digest('hex').slice(0, 12);

/** The drawing without its ground: what a tint may not change. */
const withoutGround = (svg: string) =>
  svg.replace(/<rect width="36" height="36" fill="[^"]+"\/>/, '<ground/>');

describe('a generated face', () => {
  it('is boring-avatars’ beam drawing for a seed, worked out from its source', () => {
    // The seed `a` hashes to 97: the wrapper is palette[1], the ground palette[2], the eyes and
    // mouth black on that wrapper, and the shifts follow the digits of 97.
    expect(faceSvg('a')).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" role="img">' +
        '<mask id="face-2p" maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">' +
        '<rect width="36" height="36" rx="72" fill="#FFFFFF"/></mask>' +
        '<g mask="url(#face-2p)">' +
        '<rect width="36" height="36" fill="#a88bf0"/>' +
        '<rect x="0" y="0" width="36" height="36" transform="translate(7 -3) rotate(97 18 18) scale(1.1)" fill="#5cc08a" rx="6"/>' +
        '<g transform="translate(3.5 -6) rotate(-7 18 18)">' +
        '<path d="M15 20c2 1 4 1 6 0" stroke="#000000" fill="none" stroke-linecap="round"/>' +
        '<rect x="12" y="14" width="1.5" height="2" rx="1" stroke="none" fill="#000000"/>' +
        '<rect x="22" y="14" width="1.5" height="2" rx="1" stroke="none" fill="#000000"/>' +
        '</g></g></svg>',
    );
  });

  it('is the same everywhere for one seed', () => {
    const seeds = ['Camille', 'Mamie Odile', 'Nadia', 'Tom', 'Éloïse', '7f3a9c'];
    expect(seeds.map((seed) => print(faceSvg(seed)))).toMatchInlineSnapshot(`
      [
        "baad7476f3a9",
        "49b5282e5ebd",
        "6bdd52f7f9c6",
        "6dd3c2501950",
        "0af48f105501",
        "f1c9acd8620c",
      ]
    `);
  });

  it('reads a name however it was typed', () => {
    expect(faceSvg('  Éloïse '.normalize('NFD'))).toBe(faceSvg('Éloïse'));
    expect(faceSvg('Tom')).not.toBe(faceSvg('Nadia'));
  });

  it('takes a size in pixels', () => {
    expect(faceSvg('Tom', { size: 128 })).toContain(
      'fill="none" role="img" width="128" height="128">',
    );
  });

  it('takes a tint as its ground alone, the face staying the seed’s', () => {
    const tinted = faceSvg('Tom', { tint: 'coral' });
    expect(tinted).toContain('<rect width="36" height="36" fill="#FFD6D6"/>');
    expect(withoutGround(tinted)).toBe(withoutGround(faceSvg('Tom')));
  });
});
