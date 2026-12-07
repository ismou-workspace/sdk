import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { APP_BRANDS, type AppBrand, appFaviconSvg } from './app-brands.ts';

export const appIconVariants = cva('inline-block shrink-0 select-none', {
  variants: {
    size: {
      /** Inside a sentence of small text. */
      inline: 'size-3.5',
      /** Inline with text: a log row, a menu item. */
      xs: 'size-5',
      sm: 'size-6',
      md: 'size-8',
      lg: 'size-12',
      xl: 'size-16',
    },
  },
  defaultVariants: { size: 'md' },
});

export type AppIconSize = NonNullable<VariantProps<typeof appIconVariants>['size']>;

export interface AppIconProps
  extends Omit<React.ComponentProps<'img'>, 'children' | 'src' | 'alt'>,
    VariantProps<typeof appIconVariants> {
  /** Which app's mark to draw (core, account and admin blue, contacts orange, drive violet, calendar green, artemis pink; office and google show their product's logo). */
  brand: AppBrand;
  /** Accessible name, e.g. the app name. Omit when the name is printed next to the icon. */
  label?: string;
}

/** Data URLs of the brand images, built once per brand. */
const iconUrls = new Map<AppBrand, string>();

function appIconUrl(brand: AppBrand): string {
  let url = iconUrls.get(brand);
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(appFaviconSvg(brand))}`;
    iconUrls.set(brand, url);
  }
  return url;
}

/**
 * An app's logo, as an image: exactly the SVG served as its favicon and at its icon URL (app
 * switchers show that URL), so the mark looks the same in the sidebar, the switcher and the
 * browser tab.
 */
export function AppIcon({ brand, size, label, className, ...props }: AppIconProps) {
  return (
    <img
      data-slot="app-icon"
      data-brand={brand}
      data-size={size ?? 'md'}
      data-primary={APP_BRANDS[brand].primary}
      src={appIconUrl(brand)}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      draggable={false}
      className={cn(appIconVariants({ size }), className)}
      {...props}
    />
  );
}

export type BrandAppIconProps = Omit<AppIconProps, 'brand'>;

/** The core's logo, Ismou Workspace's: a white I of two triangles on blue. */
export function CoreAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="core" {...props} />;
}

/** The Account interface's logo: a white key on orange. */
export function AccountAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="account" {...props} />;
}

/** The drive app's logo: a white folder on blue. */
export function DriveAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="drive" {...props} />;
}

/** The calendar app's logo: a white calendar page on green. */
export function CalendarAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="calendar" {...props} />;
}

/** The contacts app's logo: a white person on green. */
export function ContactsAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="contacts" {...props} />;
}

/** The Artemis assistant's logo: its white mascot on pink, looking out. */
export function ArtemisAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="artemis" {...props} />;
}

/** The Google bridge's logo: Google's own "G". */
export function GoogleAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="google" {...props} />;
}

/** The administration logo: a white cog on red. */
export function AdminAppIcon(props: BrandAppIconProps) {
  return <AppIcon brand="admin" {...props} />;
}
