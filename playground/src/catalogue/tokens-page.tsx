import { TINTS, TOKENS } from '@ismou-workspace/ui/brand';
import type { ReactNode } from 'react';

const SIZES = [
  'text-display',
  'text-display-phone',
  'text-title',
  'text-subtitle',
  'text-reading',
  'text-body',
  'text-small',
  'text-code',
];
const RADII = [
  'rounded-scene',
  'rounded-phone',
  'rounded-box',
  'rounded-control',
  'rounded-inner',
  'rounded-segment',
  'rounded-small',
  'rounded-image',
  'rounded-chip',
  'rounded-word',
  'rounded-app',
];
const SHADOWS = [
  'shadow-rest',
  'shadow-float',
  'shadow-front',
  'shadow-lift',
  'shadow-note',
  'shadow-photo',
  'shadow-paper',
  'shadow-halo',
  'shadow-picked',
];

/** A colour, its name under it: nothing is written on a swatch. */
function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <li>
      <div className="h-14 rounded-small shadow-rest" style={{ background: value }} />
      <p className="mt-2 text-small">
        {name}
        <br />
        {value}
      </p>
    </li>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="mb-4 text-title">{title}</h2>
      {children}
    </section>
  );
}

const GRID = 'grid grid-cols-6 gap-4 narrow:grid-cols-4 phone:grid-cols-2';

export function TokensPage() {
  return (
    <main data-screen data-page className="h-dvh overflow-y-auto">
      <div className="mx-auto max-w-[1100px] px-7 py-14 phone:px-4 phone:py-7">
        <p>
          <a href="/">Catalogue</a>
        </p>
        <h1 className="mt-4 text-display phone:text-display-phone">Tokens</h1>
        <Part title="Inks and grounds">
          <ul className={GRID}>
            {Object.entries(TOKENS.colors).map(([name, value]) => (
              <Swatch key={name} name={name} value={value} />
            ))}
          </ul>
        </Part>
        <Part title="Tints">
          <ul className={GRID}>
            {Object.entries(TINTS).flatMap(([tint, shades]) =>
              Object.entries(shades).map(([shade, value]) => (
                <Swatch key={`${tint}-${shade}`} name={`${tint} ${shade}`} value={value} />
              )),
            )}
          </ul>
        </Part>
        <Part title="Type">
          {SIZES.map((size) => (
            <p key={size} className={size}>
              {size}
            </p>
          ))}
          <p data-tiny className="text-tiny">
            text-tiny, for three things only
          </p>
          <p className="font-mono text-code">font-mono</p>
        </Part>
        <Part title="Radii">
          <ul className={GRID}>
            {RADII.map((radius) => (
              <li key={radius}>
                <div className={`size-[112px] bg-mist-deep ${radius}`} />
                <p className="mt-2 text-small">{radius}</p>
              </li>
            ))}
          </ul>
        </Part>
        <Part title="Shadows">
          <ul className={GRID}>
            {SHADOWS.map((shadow) => (
              <li key={shadow}>
                <div className={`h-14 rounded-small ${shadow}`} />
                <p className="mt-4 text-small">{shadow}</p>
              </li>
            ))}
          </ul>
        </Part>
      </div>
    </main>
  );
}
