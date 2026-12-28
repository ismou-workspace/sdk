/** The size of a tile once its row is filled. */
export interface TileSize {
  width: number;
  height: number;
}

/**
 * Cuts tiles, in order, into full rows: each row as near the target height as the whole allows,
 * nothing cropped, the last row full like the others. A row too short to fill the width stops at
 * 1.9 times the target, and costs much.
 */
export function justifyRows(
  ratios: readonly number[],
  width: number,
  target: number,
  gap: number,
): TileSize[] {
  const sums = [0];
  for (const ratio of ratios) sums.push((sums.at(-1) as number) + ratio);
  const heightOf = (from: number, to: number) =>
    (width - gap * (to - from - 1)) / ((sums[to] as number) - (sums[from] as number));
  const cost = [0];
  const cut = [0];
  for (let end = 1; end <= ratios.length; end++) {
    cost[end] = Number.POSITIVE_INFINITY;
    for (let start = 0; start < end; start++) {
      const height = heightOf(start, end);
      const total =
        (cost[start] as number) + Math.log(height / target) ** 2 + (height > target * 1.9 ? 50 : 0);
      if (total < (cost[end] as number)) {
        cost[end] = total;
        cut[end] = start;
      }
    }
  }
  const sizes: TileSize[] = new Array(ratios.length);
  for (let end = ratios.length; end > 0; end = cut[end] as number) {
    const start = cut[end] as number;
    // Half a pixel short, so that rounding never sends the last tile to the next line.
    const height = Math.min(heightOf(start, end) - 0.5 / (end - start), target * 1.9);
    for (let index = start; index < end; index++) {
      sizes[index] = { width: (ratios[index] as number) * height, height };
    }
  }
  return sizes;
}
