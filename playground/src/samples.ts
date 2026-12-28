/** Pictures for the examples: hills under a sky, drawn here so the catalogue needs no file. */
function scene(sky: string, far: string, near: string, sun: string, ratio = 1.333): string {
  const width = Math.round(400 * ratio);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 400" preserveAspectRatio="xMidYMid slice" width="${width}" height="400"><rect width="${width}" height="400" fill="${sky}"/><circle cx="${width * 0.72}" cy="105" r="46" fill="${sun}"/><path d="M0 250Q${width * 0.3} 160 ${width * 0.62} 252T${width} 230V400H0Z" fill="${far}"/><path d="M0 320Q${width * 0.45} 250 ${width} 330V400H0Z" fill="${near}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const SAMPLES = {
  dune: scene('#a9cdf5', '#d9b98a', '#8a6d4b', '#fff4d6'),
  sea: scene('#7fc4e8', '#2a7fb0', '#155a7a', '#ffffff'),
  meadow: scene('#cfe8d6', '#6fae6a', '#3d7a42', '#ffd34d', 0.75),
  poppies: scene('#f7d9c4', '#c4563f', '#6f8f3a', '#ffffff', 1),
  dusk: scene('#b9a6e8', '#6b4fa8', '#2f2450', '#ffcf8a', 0.75),
  field: scene('#dbeafc', '#e8c65a', '#a98a2c', '#fff', 1),
};
