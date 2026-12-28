import { z } from 'zod';

/**
 * An absolute `http:` or `https:` URL: what an app may hand the platform as a link or an icon.
 * Other schemes (`javascript:`, `data:`) would run or show in whichever app renders the link,
 * and apps never trust each other.
 */
export const WebUrlSchema = z.url({ protocol: /^https?$/ });
