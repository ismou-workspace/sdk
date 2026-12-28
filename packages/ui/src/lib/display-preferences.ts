/** How someone likes their lists and their motion: the stylesheet reads them on `<html>`. */
export interface DisplayPreferences {
  rows: 'comfortable' | 'compact';
  motion: 'full' | 'reduced';
}

export function setDisplayPreferences({ rows, motion }: DisplayPreferences): void {
  const { dataset } = document.documentElement;
  dataset.rows = rows;
  dataset.motion = motion;
}
