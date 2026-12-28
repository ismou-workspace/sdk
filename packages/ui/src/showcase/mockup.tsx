import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface MockupProps {
  /** What is shown, for a screen reader: the app inside is only to be looked at. */
  label: string;
  /** A phone is 360 × 740; a window takes the width it is given, the app laid out 1100 wide. */
  kind?: 'window' | 'phone';
  /** The real app: its own components, no screenshot. */
  children: React.ReactNode;
  className?: string;
}

const WINDOW = { width: 1100, height: 720 };

/** The app inside is its own container, so it lays itself out for that size, and holds what is fixed. */
const app: React.CSSProperties = {
  containerType: 'inline-size',
  containerName: 'app',
  transform: 'translateZ(0)',
};

/** To show an app, the app itself, in a window or a phone: no device frame, no browser bar. */
export function Mockup({ label, kind = 'window', children, className }: MockupProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);
  React.useLayoutEffect(() => {
    const element = frame.current;
    if (!element || kind === 'phone') return;
    const observer = new ResizeObserver(() => setScale(element.clientWidth / WINDOW.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [kind]);

  if (kind === 'phone') {
    return (
      <div
        role="img"
        aria-label={label}
        data-free-corners
        className={cn(
          'h-185 w-90 max-w-full shrink-0 overflow-hidden rounded-phone bg-white shadow-front',
          className,
        )}
      >
        <div inert className="h-full" style={app}>
          {children}
        </div>
      </div>
    );
  }
  return (
    <div
      ref={frame}
      role="img"
      aria-label={label}
      data-free-corners
      style={{ aspectRatio: `${WINDOW.width} / ${WINDOW.height}` }}
      className={cn('w-full overflow-hidden rounded-box bg-white shadow-float', className)}
    >
      <div inert className="origin-top-left" style={{ ...app, ...WINDOW, scale }}>
        {children}
      </div>
    </div>
  );
}

/** Phones side by side, which slide. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a scrolling area, not a set of fields.
    <div
      role="group"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: reached to slide it with the arrows.
      tabIndex={0}
      className="flex snap-x gap-7 overflow-x-auto p-2 pb-14 [scrollbar-width:thin] *:snap-center phone:gap-4"
    >
      {children}
    </div>
  );
}

Mockup.Row = Row;
