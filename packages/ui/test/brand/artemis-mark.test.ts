import { platformDefinition } from '@ismou-workspace/mascot';
import { describe, expect, it } from 'vitest';
import { APP_BRANDS } from '../../src/brand/app-brands.ts';

const definition = platformDefinition();
if (!definition.eyes) throw new Error('the platform mascot has no eyes');
const eyes = definition.eyes;

/** The mascot's 100-unit box, set on the glyphs' 24px grid around its centre. */
const SCALE = 0.26;
const OFFSET = 12 - 50 * SCALE;
/** One point of the body's outline in three is enough at icon sizes. */
const STEP = 3;
/** An open eye, as open-bot-avatar draws it at rest: a pill, enlarged on screen. */
const EYE_WIDTH = 4;
const EYE_HEIGHT = 11;
const EYE_BOOST = 1.45;

const at = (value: number) => String(Number((value * SCALE + OFFSET).toFixed(2)));
const length = (value: number) => String(Number((value * SCALE).toFixed(2)));

function bodyOnGrid(): string {
  const numbers = (definition.body.path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const points: string[] = [];
  for (let index = 0; index < numbers.length; index += 2 * STEP) {
    points.push(`${at(numbers[index] ?? 0)} ${at(numbers[index + 1] ?? 0)}`);
  }
  return `M${points.join('L')}Z`;
}

function eyesOnGrid(): string {
  const { x, y, spacing, scale } = eyes;
  const width = EYE_WIDTH * EYE_BOOST * scale;
  const height = EYE_HEIGHT * EYE_BOOST * scale;
  const radius = width / 2;
  const pill = (centre: number) => {
    const left = centre - width / 2;
    const top = y - height / 2;
    const r = length(radius);
    return (
      `M${at(left)} ${at(top + radius)}A${r} ${r} 0 0 1 ${at(left + width)} ${at(top + radius)}` +
      `L${at(left + width)} ${at(top + height - radius)}A${r} ${r} 0 0 1 ${at(left)} ${at(top + height - radius)}Z`
    );
  };
  return pill(x - spacing / 2) + pill(x + spacing / 2);
}

describe('the Artemis mark', () => {
  it('is the mascot, its eyes cut out of its body', () => {
    expect(APP_BRANDS.artemis.glyph).toBe(
      `<path fill="#fff" fill-rule="evenodd" d="${bodyOnGrid()}${eyesOnGrid()}"/>`,
    );
  });

  it('is pink: its eyes take the colour of its tile, as the calendar its days', () => {
    expect(APP_BRANDS.artemis.primary).toBe('pink');
  });
});
