/** How someone likes their motion: the stylesheet reads it on `<html>`. */
export interface DisplayPreferences {
  motion: 'full' | 'reduced';
}

export function setDisplayPreferences({ motion }: DisplayPreferences): void {
  const { dataset } = document.documentElement;
  dataset.motion = motion;
}
