import {
  auditContrast,
  auditInk,
  auditRadii,
  auditTargets,
  auditTextSize,
} from '@ismou-workspace/ui/testing';
import { afterEach, describe, expect, it } from 'vitest';
import '../src/styles.css';

/** A page written by hand, with a fault planted or not. */
function plant(html: string): HTMLElement {
  const host = document.body.appendChild(document.createElement('div'));
  host.innerHTML = html;
  return host;
}

afterEach(() => document.body.replaceChildren());

const nested = (radius: number) =>
  `<div class="rounded-box bg-mist p-2" style="width:200px">
     <div class="bg-white" style="height:100px;border-radius:${radius}px"></div>
   </div>`;

describe('radii', () => {
  it('passes outside = inside + margin', () => {
    expect(auditRadii(plant(nested(20)))).toEqual([]);
  });

  it('finds a curve that isn’t parallel', () => {
    expect(auditRadii(plant(nested(28)))).toMatchObject([
      { rule: 'radius', expected: 'Top Left: 20 in 28 at 8', found: '28' },
    ]);
  });

  it('leaves a pill, a free shape and a counter-example alone', () => {
    const pill =
      '<div class="rounded-box bg-mist p-7"><div class="h-11 rounded-full bg-white"></div></div>';
    expect(auditRadii(plant(pill))).toEqual([]);
    expect(
      auditRadii(
        plant(nested(28).replace('class="bg-white"', 'class="bg-white" data-free-corners')),
      ),
    ).toEqual([]);
    expect(auditRadii(plant(`<div data-counter-example>${nested(28)}</div>`))).toEqual([]);
  });
});

describe('contrast', () => {
  it('finds grey on a tint, and passes ink on it', () => {
    const faults = auditContrast(
      plant('<p class="bg-coral-soft text-grey">Grey</p><p class="bg-coral-soft text-ink">Ink</p>'),
    );
    expect(faults).toMatchObject([{ rule: 'contrast', expected: 'text at 4.5' }]);
    expect(faults).toHaveLength(1);
  });

  it('asks 3 of large text, against the worst end of a light', () => {
    expect(auditContrast(plant('<p class="text-title text-edge">Large</p>'))).toEqual([]);
    expect(
      auditContrast(
        plant('<div data-tint="blue" class="light-scene"><p class="text-blue">On light</p></div>'),
      ),
    ).toHaveLength(1);
  });

  it('asks 3 of a field’s box', () => {
    const field = (border: string) =>
      `<div data-boundary class="h-11 w-full border ${border}"></div>`;
    expect(auditContrast(plant(field('border-edge')))).toEqual([]);
    expect(auditContrast(plant(field('border-line')))).toMatchObject([
      { expected: 'a boundary at 3' },
    ]);
  });
});

describe('text size', () => {
  it('finds what is under 14 px, but for what is marked tiny', () => {
    const faults = auditTextSize(
      plant('<p style="font-size:13px">Small</p><p data-tiny class="text-tiny">Tiny</p>'),
    );
    expect(faults).toMatchObject([{ rule: 'text-size', found: '13' }]);
  });
});

describe('targets', () => {
  it('finds a control under 44, and counts what `hit` adds', () => {
    const faults = auditTargets(
      plant(
        '<button class="size-8">a</button><button class="hit size-8">b</button><p>A <a href="/x">link</a> in a sentence.</p>',
      ),
    );
    expect(faults).toMatchObject([{ rule: 'target', found: '32 × 32' }]);
    expect(faults).toHaveLength(1);
  });

  it('counts what a stretched name covers: its card is its hit area', () => {
    const card =
      '<article class="relative" style="width:300px;height:160px"><h3><button class="min-w-0 text-left after:absolute after:inset-0">Name</button></h3></article>';
    expect(auditTargets(plant(card))).toEqual([]);
    // Nothing positioned holds it: what its ::after covers is not known, so the line is measured.
    const loose =
      '<div style="width:300px;height:160px"><button class="min-w-0 text-left after:absolute after:inset-0">Name</button></div>';
    expect(auditTargets(plant(loose))).toMatchObject([{ rule: 'target', expected: '44 × 44' }]);
    const line = '<div style="width:300px;height:24px"><button class="min-w-0">Name</button></div>';
    expect(auditTargets(plant(line))).toMatchObject([{ rule: 'target', expected: '44 × 44' }]);
  });
});

describe('ink', () => {
  it('finds a second ink action on a screen, a dialog having its own', () => {
    const action = '<button data-ink class="size-11 bg-ink"></button>';
    expect(
      auditInk(plant(`<div data-screen>${action}<div data-screen>${action}</div></div>`)),
    ).toEqual([]);
    expect(auditInk(plant(`<div data-screen>${action}${action}</div>`))).toMatchObject([
      { rule: 'ink', expected: 'one ink action' },
    ]);
  });
});
