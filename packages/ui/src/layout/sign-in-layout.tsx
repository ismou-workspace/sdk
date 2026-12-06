import type * as React from 'react';
import { BrandSurface } from '../brand/brand-surface.tsx';
import { Mascot } from '../mascot/mascot.tsx';

export interface SignInLayoutProps {
  /** Large statement on the painted half, e.g. "One password — that's it.". None by default. */
  slogan?: React.ReactNode;
  /** Title above the form, e.g. "Sign in". No subtitle by design. */
  heading?: React.ReactNode;
  /** The form. */
  children: React.ReactNode;
  /** Under the form, e.g. a "No account yet? Register" line. */
  footer?: React.ReactNode;
  /** Spins the mascot, e.g. while the credentials are being checked. */
  thinking?: boolean;
}

/**
 * The sign-in screen, split in two: the painted half (the primary, the white mascot in its
 * top corner, the slogan) and a plain white half with the form centered. On narrow screens the
 * painted half becomes a compact band on top.
 */
export function SignInLayout({
  slogan,
  heading,
  children,
  footer,
  thinking = false,
}: SignInLayoutProps) {
  return (
    <div
      data-slot="sign-in-layout"
      className="grid min-h-svh grid-rows-[auto_1fr] bg-card lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:grid-rows-1"
    >
      <BrandSurface className="flex min-h-44 flex-col justify-between gap-8 p-6 sm:p-8 lg:min-h-svh lg:p-12">
        <Mascot size={56} color="white" eyeColor="var(--primary-deep)" thinking={thinking} />
        {slogan && (
          <p className="max-w-[13ch] text-balance font-semibold text-[2rem] leading-[1.02] tracking-[-0.035em] sm:text-[2.5rem] lg:text-[3.5rem] xl:text-[4rem]">
            {slogan}
          </p>
        )}
      </BrandSurface>

      <main className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="flex w-full max-w-sm flex-col gap-8">
          {heading && <h1 className="font-semibold text-2xl tracking-tight">{heading}</h1>}
          {children}
          {footer && <div className="text-muted-foreground text-sm">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
