import { type AppIconId, appIconSvg } from '../brand/app-icons.ts';
import { cn } from '../lib/cn.ts';

export type AppIconProps = {
  /** In pixels. */
  size?: number;
  /** The app's name, for screen readers; nothing when it is written beside it. */
  label?: string;
  className?: string;
} & ({ app: AppIconId; src?: never } | { src: string; app?: never });

/** An app's icon: one of the platform's, or the file an app serves. */
export function AppIcon({ app, src, size = 56, label = '', className }: AppIconProps) {
  return (
    <img
      data-free-corners
      src={src ?? `data:image/svg+xml,${encodeURIComponent(appIconSvg(app as AppIconId))}`}
      alt={label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={cn('shrink-0 rounded-app', className)}
    />
  );
}
