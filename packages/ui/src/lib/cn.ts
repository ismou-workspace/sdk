import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge, validators } from 'tailwind-merge';

/** The names of `styles/theme.css` that tailwind-merge can't guess: `text-title` is a size, not a colour. */
const merge = extendTailwindMerge<'duration' | 'z'>({
  extend: {
    theme: {
      text: [
        'display',
        'display-phone',
        'title',
        'subtitle',
        'reading',
        'body',
        'small',
        'code',
        'tiny',
      ],
      'font-weight': ['normal', 'medium', 'bold'],
      radius: [
        'scene',
        'phone',
        'box',
        'control',
        'inner',
        'segment',
        'small',
        'image',
        'chip',
        'word',
        'app',
      ],
      shadow: ['rest', 'float', 'front', 'lift', 'note', 'photo', 'paper', 'halo', 'picked'],
      ease: ['quick', 'move', 'bounce'],
      tracking: ['snug', 'code', 'word', 'wordmark'],
      animate: ['rise', 'arrive', 'sheet', 'bone', 'turn', 'voice', 'blink', 'think'],
    },
    classGroups: {
      duration: [{ duration: ['quick', 'move', 'words'] }],
      z: [
        {
          z: [
            'bar',
            'viewer',
            'tooltip',
            'window-drop',
            'menu',
            'door',
            { local: [validators.isInteger] },
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
