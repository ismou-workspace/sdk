import * as ui from '@ismou-workspace/ui';
import * as editor from '@ismou-workspace/ui/editor';
import * as pdf from '@ismou-workspace/ui/pdf';
import * as rich from '@ismou-workspace/ui/rich';
import * as showcase from '@ismou-workspace/ui/showcase';
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>(['../src/pages/**/*.page.tsx', '../src/samples*.tsx'], {
  eager: true,
  query: '?raw',
  import: 'default',
});
const drawn = Object.values(sources).join('\n');

/** Parts that only ever show inside the component they belong to. */
const PART_OF: Record<string, string> = {
  AnswerMark: 'GuestChip',
  CopyRecord: 'CopyRecords',
  PickCircle: 'Row',
};

/** They draw nothing: one titles the tab, the other tells a dialog's content where it is. */
const INVISIBLE = ['DocumentTitle', 'DialogViewContext'];

/** A component is a function, or an object React made, named in capitals then small letters. */
const components = [ui, editor, pdf, rich, showcase].flatMap((entry) =>
  Object.entries(entry)
    .filter(
      ([name, value]) => /^[A-Z][a-z]/.test(name) && ['function', 'object'].includes(typeof value),
    )
    .map(([name]) => name),
);

describe('the catalogue', () => {
  it('draws every component the design system exports', () => {
    const missing = components.filter(
      (name) =>
        !INVISIBLE.includes(name) && !new RegExp(`<${PART_OF[name] ?? name}\\b`).test(drawn),
    );
    expect(components.length).toBeGreaterThan(100);
    expect(missing).toEqual([]);
  });
});
