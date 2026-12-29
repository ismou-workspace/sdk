/**
 * The plain values of `styles/theme.css`, for who has no CSS: the phone's apps, icons, the pictures
 * servers draw. A test compares each with the stylesheet. No React, nothing at run time.
 */
import type { Tint } from '@ismou-workspace/contracts';

/** What lights a page: one of the six, Artemis's pink, or none. */
export type PageTint = Tint | 'pink' | 'none';

export const TINTS: Readonly<Record<Tint | 'pink', { soft: string; base: string; ink: string }>> = {
  blue: { soft: '#d6e8ff', base: '#1f5bff', ink: '#0b3bbd' },
  coral: { soft: '#ffd6d6', base: '#ff3b3b', ink: '#a90d1a' },
  mint: { soft: '#cdf5df', base: '#00a862', ink: '#00593a' },
  butter: { soft: '#fff1b0', base: '#ffc400', ink: '#17121f' },
  peach: { soft: '#ffdcc8', base: '#ff6a1f', ink: '#9c2a00' },
  lilac: { soft: '#e6dcff', base: '#7a3dff', ink: '#4a12c4' },
  pink: { soft: '#ffe1f1', base: '#ff2e9f', ink: '#17121f' },
};

export const TOKENS = {
  colors: {
    ink: '#17121f',
    inkSoft: '#352d42',
    grey: '#6b6475',
    edge: '#8b8595',
    line: '#e9e6ef',
    mist: '#f6f4fb',
    mistDeep: '#ebe7f4',
    white: '#ffffff',
    placeholder: '#766f81',
    track: '#dcd7e6',
    veil: '#3a1e6b0a',
    veilDeep: '#3a1e6b14',
  },
  radii: { scene: 56, phone: 36, box: 28, control: 22, inner: 20, small: 16, image: 12 },
  shadows: {
    rest: '0 0 0 1px #2d1a4d14',
    float: '0 12px 40px -8px #3a1e6b4d, 0 0 0 1px #2d1a4d12',
    front: '0 30px 90px -20px #3a1e6b73, 0 0 0 1px #2d1a4d12',
    lift: '0 3px 14px -3px #2d1a4d47',
  },
} as const;

/**
 * The two colours of the drawings (app icons, kinds, faces): a soft ground and a bold shape. Butter
 * is deeper than the token, as a shape has to hold on its own ground.
 */
export const DRAWING_COLOURS: Readonly<Record<Tint, { soft: string; bold: string }>> = {
  blue: { soft: '#D6E8FF', bold: '#1F5BFF' },
  coral: { soft: '#FFD6D6', bold: '#FF3B3B' },
  mint: { soft: '#CDF5DF', bold: '#00A862' },
  butter: { soft: '#FFF1B0', bold: '#FFB800' },
  peach: { soft: '#FFDCC8', bold: '#FF6A1F' },
  lilac: { soft: '#E6DCFF', bold: '#7A3DFF' },
};
