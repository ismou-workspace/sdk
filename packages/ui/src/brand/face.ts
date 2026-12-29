/**
 * Someone without a photo: a face drawn from the seed, the same for one seed everywhere. It is the
 * `beam` drawing of boring-avatars 2.0.4 and its palette, the faces Ismou drew before 1.0, ported to
 * a plain SVG string: no React, no dependency, so servers draw it too. The seed is the account's
 * `avatar.seed`, or the person's name when nothing else is known.
 *
 * The port follows boring-avatars' source (`beam`, and its hash and digit helpers) line for line; its
 * licence, which applies to this code, is kept below.
 *
 * MIT License
 *
 * Copyright (c) 2021 boringdesigners
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { Tint } from '@ismou-workspace/contracts';
import { DRAWING_COLOURS } from './tints.ts';

/** boring-avatars' palette, in its order: a face's colours are picked from it by the seed. */
const PALETTE = ['#6f9cf2', '#5cc08a', '#a88bf0', '#f5c84c', '#f39a5b', '#ef7a7a'] as const;

/** The drawing's box: its units, as boring-avatars has them. */
const BOX = 36;

const pick = (index: number): string => PALETTE[index % PALETTE.length] ?? PALETTE[0];

/** boring-avatars' `hashCode`: a 32-bit string hash, made positive. */
function hashCode(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index++) {
    hash = ((hash << 5) - hash + name.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

/** The decimal digit of `value` at `position` (units are 0). */
const digit = (value: number, position: number) => Math.floor((value / 10 ** position) % 10);

const isEven = (value: number, position: number) => digit(value, position) % 2 === 0;

/**
 * `value` modulo `modulus`; when `position` is given, negative if that digit of `value` is even.
 * This is how boring-avatars spreads one hash over several values.
 */
function spread(value: number, modulus: number, position?: number): number {
  const remainder = value % modulus;
  return position !== undefined && isEven(value, position) ? -remainder : remainder;
}

/** The face's colour on a given ground: black on a light one, white on a dark one. */
function contrast(hex: string): string {
  const digits = hex.replace(/^#/, '');
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((at) =>
    Number.parseInt(digits.slice(at, at + 2), 16),
  );
  return (red * 299 + green * 587 + blue * 114) / 1000 >= 128 ? '#000000' : '#FFFFFF';
}

/**
 * A face from a seed. `tint`, when someone chose one, is the ground behind the face and nothing
 * else: the face's own colours stay the seed's. Without one, the ground is the palette's colour for
 * the seed, as the old drawing had it.
 */
export function faceSvg(seed: string, { tint, size }: { tint?: Tint; size?: number } = {}): string {
  const name = seed.trim().normalize('NFC');
  const hash = hashCode(name);

  const wrapper = pick(hash);
  const background = pick(hash + 13);
  const ground = tint ? DRAWING_COLOURS[tint].soft : background;
  const face = contrast(wrapper);

  // The wrapper (the head) is shifted, turned and scaled; the face sits on it.
  const shiftOf = (value: number) => (value < 5 ? value + BOX / 9 : value);
  const wrapperX = shiftOf(spread(hash, 10, 1));
  const wrapperY = shiftOf(spread(hash, 10, 2));
  const wrapperRotate = spread(hash, 360);
  const wrapperScale = 1 + spread(hash, BOX / 12) / 10;
  const isCircle = isEven(hash, 1);
  const isMouthOpen = isEven(hash, 2);
  const eyeSpread = spread(hash, 5);
  const mouthSpread = spread(hash, 3);
  const faceRotate = spread(hash, 10, 3);
  const faceX = wrapperX > BOX / 6 ? wrapperX / 2 : spread(hash, 8, 1);
  const faceY = wrapperY > BOX / 6 ? wrapperY / 2 : spread(hash, 7, 2);

  const mouth = isMouthOpen
    ? `<path d="M15 ${19 + mouthSpread}c2 1 4 1 6 0" stroke="${face}" fill="none" stroke-linecap="round"/>`
    : `<path d="M13,${19 + mouthSpread} a1,0.75 0 0,0 10,0" fill="${face}"/>`;
  const eyes =
    `<rect x="${14 - eyeSpread}" y="14" width="1.5" height="2" rx="1" stroke="none" fill="${face}"/>` +
    `<rect x="${20 + eyeSpread}" y="14" width="1.5" height="2" rx="1" stroke="none" fill="${face}"/>`;

  // The mask id comes from the seed, so one document can hold many faces without React's useId.
  const mask = `face-${hash.toString(36)}`;
  const sized = size ? ` width="${size}" height="${size}"` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}" fill="none" role="img"${sized}>` +
    `<mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="${BOX}" height="${BOX}">` +
    `<rect width="${BOX}" height="${BOX}" rx="${BOX * 2}" fill="#FFFFFF"/></mask>` +
    `<g mask="url(#${mask})">` +
    `<rect width="${BOX}" height="${BOX}" fill="${ground}"/>` +
    `<rect x="0" y="0" width="${BOX}" height="${BOX}" transform="translate(${wrapperX} ${wrapperY}) rotate(${wrapperRotate} ${BOX / 2} ${BOX / 2}) scale(${wrapperScale})" fill="${wrapper}" rx="${isCircle ? BOX : BOX / 6}"/>` +
    `<g transform="translate(${faceX} ${faceY}) rotate(${faceRotate} ${BOX / 2} ${BOX / 2})">${mouth}${eyes}</g>` +
    `</g></svg>`
  );
}
