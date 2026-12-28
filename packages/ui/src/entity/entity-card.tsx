import type { EntityCard as Card } from '@ismou-workspace/contracts';
import { useLocale } from '@ismou-workspace/translations/react';
import {
  CalendarBlankIcon,
  EnvelopeSimpleIcon,
  FileIcon,
  type Icon,
  NoteIcon,
  PaperclipIcon,
  SquaresFourIcon,
  UserIcon,
} from '@phosphor-icons/react';
import type * as React from 'react';
import { kindOf } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import { platformIcon } from '../lib/platform-icons.ts';
import { Avatar } from '../show/avatar.tsx';
import { Badge } from '../show/badge.tsx';
import { KindIcon } from '../show/kind-icon.tsx';

const SHAPE_ICONS: Record<Exclude<Card['shape'], 'record'>, Icon> = {
  event: CalendarBlankIcon,
  message: EnvelopeSimpleIcon,
  person: UserIcon,
  file: FileIcon,
  note: NoteIcon,
  plain: SquaresFourIcon,
};

/** A moment as written: a day, with its time unless the whole day is meant. */
function when(value: string, locale: string, time: boolean, timeZone?: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  // A day alone has no time zone: read as UTC, it is written as UTC.
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const zone = day ? 'UTC' : timeZone;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(time && !day && { timeStyle: 'short' }),
    ...(zone && { timeZone: zone }),
  }).format(date);
}

function bytes(size: number, locale: string) {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];
  const step = size < 1 ? 0 : Math.min(Math.floor(Math.log10(size) / 3), units.length - 1);
  return (size / 1000 ** step).toLocaleString(locale, {
    style: 'unit',
    unit: units[step],
    maximumFractionDigits: 1,
  });
}

function Body({ card, locale }: { card: Card; locale: string }) {
  // Details are in ink on a tint, never grey.
  const quiet = 'tint' in card && card.tint ? 'text-ink' : 'text-grey';
  const detail = cn('block truncate text-small', quiet);
  switch (card.shape) {
    case 'record':
      return (
        <>
          {card.subtitle && <span className={detail}>{card.subtitle}</span>}
          {card.status && (
            <Badge tone={card.status.tone} className="mt-2">
              {card.status.label}
            </Badge>
          )}
          {card.facts && (
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-small">
              {card.facts.map((fact) => (
                <div key={fact.label} className="contents">
                  <dt className={quiet}>{fact.label}</dt>
                  <dd className="truncate">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      );
    case 'event':
      return (
        <>
          {card.start && (
            <span className={detail}>{when(card.start, locale, !card.allDay, card.timeZone)}</span>
          )}
          {card.place && <span className={detail}>{card.place}</span>}
        </>
      );
    case 'message':
      return (
        <>
          <span className={detail}>
            {[card.from, card.date && when(card.date, locale, false)].filter(Boolean).join(', ')}
          </span>
          {card.excerpt && <span className="line-clamp-2 text-small">{card.excerpt}</span>}
          {card.attachments && (
            <span className={cn('flex items-center gap-1 text-small', quiet)}>
              <PaperclipIcon aria-hidden className="size-4 shrink-0" />
              <span className="truncate">
                {card.attachments.map((attachment) => attachment.name).join(', ')}
              </span>
            </span>
          )}
        </>
      );
    case 'person':
      return (
        <>
          {card.email && <span className={detail}>{card.email}</span>}
          {card.phone && <span className={detail}>{card.phone}</span>}
        </>
      );
    case 'file':
      return card.size === undefined ? null : (
        <span className={detail}>{bytes(card.size, locale)}</span>
      );
    case 'note':
      return card.excerpt ? <span className="line-clamp-3 text-small">{card.excerpt}</span> : null;
    case 'plain':
      return null;
  }
}

/** The picture of a thing, when its shape has one. */
function picture(card: Card): React.ReactNode {
  const framed = 'size-11 shrink-0 rounded-image object-cover';
  switch (card.shape) {
    case 'record':
      return card.image ? (
        <img data-free-corners src={card.image} alt="" className={framed} />
      ) : null;
    case 'person':
      return (
        <Avatar
          name={card.name}
          size={44}
          {...(card.photo && { photo: card.photo })}
          {...(card.seed && { seed: card.seed })}
        />
      );
    case 'file':
      return card.preview ? (
        <img data-free-corners src={card.preview} alt="" className={framed} />
      ) : (
        <KindIcon kind={kindOf(card.contentType, card.name)} size={44} />
      );
    default:
      return null;
  }
}

/**
 * What a thing is, as chapter 02's card says: its type and its shape's icon (a record names its
 * own), then what the shape carries.
 */
export function EntityCard({
  card,
  onOpen,
  className,
}: {
  card: Card;
  onOpen?: () => void;
  className?: string;
}) {
  const locale = useLocale();
  const Drawing =
    card.shape === 'record'
      ? card.icon
        ? platformIcon(card.icon)
        : SquaresFourIcon
      : SHAPE_ICONS[card.shape];
  const title =
    card.shape === 'person' || card.shape === 'file'
      ? card.name
      : card.shape === 'message'
        ? card.subject
        : card.title;
  const tint = 'tint' in card ? card.tint : undefined;
  return (
    <article
      data-surface
      data-tint={tint}
      className={cn(
        'relative grid min-w-0 gap-2 rounded-box p-5 shadow-rest',
        tint ? 'bg-tint-soft' : 'bg-white',
        onOpen && 'transition-[box-shadow] duration-quick hoverable:shadow-lift',
        className,
      )}
    >
      <p className={cn('flex items-center gap-2 text-small', !tint && 'text-grey')}>
        <Drawing aria-hidden className="size-4 shrink-0" />
        <span className="truncate">{card.typeLabel}</span>
      </p>
      <div className="flex items-start gap-3">
        {picture(card)}
        <div className="min-w-0 flex-1">
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className={cn(
                '-my-2.5 block min-h-11 min-w-11 max-w-full truncate text-left font-medium after:absolute after:inset-0 after:rounded-box',
                card.shape === 'message' && card.unread && 'font-bold',
              )}
            >
              {title}
            </button>
          ) : (
            <b className="block truncate font-medium">{title}</b>
          )}
          <Body card={card} locale={locale} />
        </div>
      </div>
    </article>
  );
}
