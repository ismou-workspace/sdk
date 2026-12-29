import {
  AppleLogoIcon,
  CloudIcon,
  GoogleLogoIcon,
  HouseSimpleIcon,
  type Icon,
} from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { platformIcon } from '../lib/platform-icons.ts';

export interface SourceProps {
  /** The mark of where it lives: a Phosphor icon, or one of the platform's by name. */
  icon: Icon | string;
  /** "At Google": read and shown on hover. */
  label: string;
  className?: string;
}

/**
 * A small grey mark beside the name of what lives elsewhere. What is at home bears none, and with
 * one source there is none anywhere.
 */
export function Source({ icon, label, className }: SourceProps) {
  const Drawing = typeof icon === 'string' ? platformIcon(icon) : icon;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid size-5 shrink-0 place-items-center text-grey on-light:text-ink',
        className,
      )}
    >
      <Drawing aria-hidden weight="bold" className="size-4" />
    </span>
  );
}

/** Where a thing is kept: the house, or the account's provider. */
export type Provider = 'ismou' | 'google' | 'nextcloud' | 'icloud';

/** The mark of each provider, as the preview draws it. */
export const PROVIDER_ICONS: Readonly<Record<Provider, Icon>> = {
  ismou: HouseSimpleIcon,
  google: GoogleLogoIcon,
  nextcloud: CloudIcon,
  icloud: AppleLogoIcon,
};

export interface ProviderSourceProps extends Omit<SourceProps, 'icon'> {
  provider: Provider;
}

/** The mark of a provider beside what it keeps: Google's logo, the Nextcloud cloud, Apple's for iCloud. */
export function ProviderSource({ provider, label, className }: ProviderSourceProps) {
  return <Source icon={PROVIDER_ICONS[provider]} label={label} {...(className && { className })} />;
}
