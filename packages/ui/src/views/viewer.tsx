import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  CaretLeftIcon,
  CaretRightIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  XIcon,
} from '@phosphor-icons/react';
import * as React from 'react';
import { buttonStyles } from '../act/button.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import { kindOf } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import { PortalContext } from '../lib/portal.ts';
import type { MenuItem } from '../lib/types.ts';
import { KindIcon } from '../show/kind-icon.tsx';
import { Player } from './player.tsx';

export interface ViewerItem {
  id: string;
  name: string;
  /** Under the name: its date. */
  detail?: string;
  contentType: string;
  /** Its address, or its bytes. */
  source: string | Blob;
  actions?: MenuItem[];
  /** Buttons before the three dots. */
  tools?: React.ReactNode;
  /** Drawn in place of what the viewer would draw from the content type. */
  body?: React.ReactNode;
  /** A small picture shown, blurred, while the picture loads. */
  placeholder?: string;
  /** The picture couldn't be loaded. */
  onError?: () => void;
}

export interface ViewerProps {
  items: readonly ViewerItem[];
  /** The one shown; `null` closes it. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Where what is shown grows from: its place in the wall. */
  from?: (item: ViewerItem) => DOMRect | undefined;
}

/** How long without a gesture before the buttons leave. */
export const VIEWER_QUIET_MS = 2600;

function useAddress(source: string | Blob) {
  const [address, setAddress] = React.useState(typeof source === 'string' ? source : undefined);
  React.useEffect(() => {
    if (typeof source === 'string') return setAddress(source);
    const url = URL.createObjectURL(source);
    setAddress(url);
    return () => URL.revokeObjectURL(url);
  }, [source]);
  return address;
}

/**
 * A document on one white sheet, the whole height of the viewer at least: text, markdown, code or
 * an archive's listing. Its name, when it has one, is a `b` at its head: the title of the sheet.
 */
export function Sheet({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-surface
      className={cn(
        'min-h-[70%] w-full max-w-170 self-start rounded-box bg-white p-14 mb-10 text-reading wrap-anywhere shadow-paper phone:px-6 phone:py-7 [&>b]:mb-7 [&>b]:block [&>b]:text-display-phone [&>b]:text-balance phone:[&>b]:text-title [&>pre]:font-mono [&>pre]:text-code [&>pre]:whitespace-pre-wrap',
        className,
      )}
      {...props}
    />
  );
}

function Text({ source }: { source: string | Blob }) {
  const [text, setText] = React.useState<string>();
  React.useEffect(() => {
    const abort = new AbortController();
    const read =
      typeof source === 'string'
        ? fetch(source, { signal: abort.signal }).then((response) => response.text())
        : source.text();
    read.then(setText, () => setText(undefined));
    return () => abort.abort();
  }, [source]);
  return <Sheet className="whitespace-pre-wrap">{text}</Sheet>;
}

function Picture({
  item,
  address,
  from,
  zoom,
  onZoom,
}: {
  item: ViewerItem;
  address: string;
  from?: ViewerProps['from'];
  /** Where a zoomed picture is looked at, in percent; none when it isn't zoomed. */
  zoom: string | undefined;
  onZoom: (at: string | undefined) => void;
}) {
  const grown = React.useRef(false);
  const [loaded, setLoaded] = React.useState(false);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a closer look for the pointer; nothing is behind it.
    <img
      data-free-corners
      src={address}
      alt={item.name}
      onError={item.onError}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const at = (value: number, size: number) => `${size ? (value / size) * 100 : 50}%`;
        onZoom(
          zoom === undefined
            ? `${at(event.clientX - box.x, box.width)} ${at(event.clientY - box.y, box.height)}`
            : undefined,
        );
      }}
      onLoad={(event) => {
        setLoaded(true);
        const image = event.currentTarget;
        const start = from?.(item);
        if (!start || grown.current || !image.animate) return;
        grown.current = true;
        const end = image.getBoundingClientRect();
        image.animate(
          [
            {
              transformOrigin: 'top left',
              transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${start.width / end.width}, ${start.height / end.height})`,
            },
            { transformOrigin: 'top left', transform: 'none' },
          ],
          { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        );
      }}
      style={{
        ...(zoom !== undefined && { transformOrigin: zoom, scale: '2.5' }),
        ...(!loaded &&
          item.placeholder !== undefined && {
            backgroundImage: `url("${item.placeholder}")`,
            backgroundSize: 'cover',
            filter: 'blur(8px)',
            width: '100%',
          }),
      }}
      className={cn(
        'max-h-full min-h-0 max-w-full animate-arrive rounded-box object-contain transition-[scale] duration-move',
        zoom === undefined ? 'cursor-zoom-in' : 'cursor-zoom-out',
      )}
    />
  );
}

function Shown({
  item,
  from,
  zoom,
  onZoom,
}: {
  item: ViewerItem;
  from?: ViewerProps['from'];
  zoom: string | undefined;
  onZoom: (at: string | undefined) => void;
}) {
  const t = useSharedMessages().common;
  const address = useAddress(item.source);
  const type = item.contentType.split(';')[0]?.trim() ?? '';
  if (item.body !== undefined) return item.body;
  if (!address) return null;
  if (type.startsWith('image/')) {
    return <Picture item={item} address={address} from={from} zoom={zoom} onZoom={onZoom} />;
  }
  if (type.startsWith('video/') || type.startsWith('audio/')) {
    const kind = type.startsWith('video/') ? 'video' : 'audio';
    return (
      <Player
        key={address}
        src={address}
        kind={kind}
        name={item.name}
        className={kind === 'video' ? 'h-full max-w-full' : 'self-center'}
      />
    );
  }
  if (type === 'application/pdf') {
    return <iframe src={address} title={item.name} className="size-full rounded-box bg-white" />;
  }
  if (type.startsWith('text/')) return <Text source={item.source} />;
  return (
    <div className="grid justify-items-center gap-4 text-center">
      <KindIcon kind={kindOf(type, item.name)} size={44} />
      <p className="wrap-anywhere">{item.name}</p>
      <a href={address} download={item.name} data-ink className={buttonStyles({ variant: 'ink' })}>
        <DownloadSimpleIcon aria-hidden weight="bold" className="size-5" />
        {t.download}
      </a>
    </div>
  );
}

/**
 * What is shown, and nothing else: pictures, PDF, text, sound and video, else the icon and
 * Download. The buttons leave after a quiet moment, any gesture calls them back; arrows and swipes
 * go on to the next.
 */
export function Viewer({ items, index, onIndexChange, onClose, from }: ViewerProps) {
  const t = useSharedMessages();
  const [element, setElement] = React.useState<HTMLDialogElement | null>(null);
  const [quiet, setQuiet] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const swipe = React.useRef<number>(undefined);
  const open = index !== null;
  const item = index === null ? undefined : items[index];
  const [zoomed, setZoomed] = React.useState<{ id: string; origin: string }>();
  const zoom = zoomed && zoomed.id === item?.id ? zoomed.origin : undefined;

  const wake = React.useCallback(() => {
    setQuiet(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuiet(true), VIEWER_QUIET_MS);
  }, []);
  React.useEffect(() => {
    if (!element || !open) return;
    element.showModal();
    element.focus();
    wake();
    return () => {
      clearTimeout(timer.current);
      element.close();
    };
  }, [element, open, wake]);

  if (index === null || !item) return null;
  const many = items.length > 1;
  const go = (step: number) => onIndexChange((index + step + items.length) % items.length);
  const picture = item.contentType.startsWith('image/') || item.contentType.startsWith('video/');
  const fading = cn(
    'transition-opacity duration-move',
    quiet && 'opacity-0 focus-within:opacity-100',
  );
  return (
    <dialog
      ref={setElement}
      data-screen
      data-free-corners
      tabIndex={-1}
      aria-label={item.name}
      onCancel={(event) => {
        event.preventDefault();
        // Escape unzooms, then closes.
        if (zoom !== undefined) setZoomed(undefined);
        else onClose();
      }}
      onPointerMove={wake}
      onPointerDown={(event) => {
        wake();
        swipe.current = event.pointerType === 'touch' ? event.clientX : undefined;
      }}
      onPointerUp={(event) => {
        const start = swipe.current;
        if (start === undefined || !many || Math.abs(event.clientX - start) < 60) return;
        go(event.clientX < start ? 1 : -1);
      }}
      onKeyDown={(event) => {
        wake();
        // Arrows move through a film or a text; elsewhere they go on.
        if (event.target instanceof HTMLInputElement) return;
        if (many && event.key === 'ArrowLeft') go(-1);
        if (many && event.key === 'ArrowRight') go(1);
      }}
      className={cn(
        'fixed inset-0 m-0 grid size-full max-h-none max-w-none grid-cols-[minmax(0,1fr)] grid-rows-[76px_minmax(0,1fr)_28px] overflow-hidden text-ink',
        picture ? 'bg-white' : 'bg-mist',
      )}
    >
      <PortalContext.Provider value={element}>
        <header className={cn('z-local-2 flex items-center gap-2 px-4', fading)}>
          <div className="flex w-35 gap-1 phone:w-11">
            <IconButton
              icon={XIcon}
              label={t.common.close}
              weight="bold"
              variant={picture ? 'mist' : 'white'}
              onClick={onClose}
            />
          </div>
          <div className="min-w-0 flex-1 text-center">
            <b className="block truncate font-medium">{item.name}</b>
            <span className="block truncate text-small">{item.detail}</span>
          </div>
          <div className="flex min-w-35 justify-end gap-1 phone:min-w-11">
            {item.tools}
            {item.actions && (
              <Menu
                items={item.actions}
                align="end"
                trigger={
                  <IconButton
                    icon={DotsThreeIcon}
                    label={t.common.moreActions}
                    weight="bold"
                    variant={picture ? 'mist' : 'white'}
                  />
                }
              />
            )}
          </div>
        </header>
        <div className="grid min-h-0 grid-cols-1 grid-rows-1 place-items-center overflow-auto px-21 phone:px-2">
          <Shown
            key={item.id}
            item={item}
            from={from}
            zoom={zoom}
            onZoom={(at) => setZoomed(at ? { id: item.id, origin: at } : undefined)}
          />
        </div>
        {many &&
          ([-1, 1] as const).map((step) => (
            <div
              key={step}
              className={cn(
                'absolute top-1/2 z-local-2 -translate-y-1/2 phone:hidden',
                step < 0 ? 'left-4' : 'right-4',
                fading,
              )}
            >
              <IconButton
                icon={step < 0 ? CaretLeftIcon : CaretRightIcon}
                label={step < 0 ? t.common.previous : t.common.next}
                weight="bold"
                variant={picture ? 'mist' : 'white'}
                onClick={() => go(step)}
              />
            </div>
          ))}
      </PortalContext.Provider>
    </dialog>
  );
}
