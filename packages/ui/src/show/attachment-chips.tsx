import { useSharedMessages } from '@ismou-workspace/translations/react';
import { DownloadSimpleIcon } from '@phosphor-icons/react';
import { Menu } from '../act/menu.tsx';
import type { Kind } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { KindIcon } from './kind-icon.tsx';

export interface AttachmentChipsProps {
  attachments: { id: string; name: string; kind: Kind }[];
  /** Opens one, without opening what holds it. */
  onOpen: (id: string) => void;
  onDownloadAll?: () => void;
  className?: string;
}

/** How many show before the count of the others. */
const SHOWN = 2;

const chip =
  'hit inline-flex h-8 min-w-0 items-center gap-1.5 rounded-small bg-mist text-small transition-[background-color] duration-quick hoverable:bg-mist-deep';

/** The attachments of a line of a list: two chips, the others behind "+N". */
export function AttachmentChips({
  attachments,
  onOpen,
  onDownloadAll,
  className,
}: AttachmentChipsProps) {
  const t = useSharedMessages().ui.attachmentChips;
  const rest = attachments.slice(SHOWN);
  const items: MenuItem[] = [
    ...rest.map((one) => ({
      id: one.id,
      label: one.name,
      media: { kind: one.kind },
      onSelect: () => onOpen(one.id),
    })),
    ...(onDownloadAll
      ? [
          'line' as const,
          {
            id: 'download-all',
            label: t.downloadAll,
            icon: DownloadSimpleIcon,
            onSelect: onDownloadAll,
          },
        ]
      : []),
  ];
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it keeps a press from reaching the line.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the keys reach the buttons, which have their own.
    <div
      onClick={(event) => event.stopPropagation()}
      className={cn('flex min-w-0 items-center gap-2 py-1.5', className)}
    >
      {attachments.slice(0, SHOWN).map((one) => (
        <button
          key={one.id}
          type="button"
          onClick={() => onOpen(one.id)}
          className={cn(chip, 'pr-3 pl-1')}
        >
          <KindIcon kind={one.kind} size={24} />
          <span className="truncate">{one.name}</span>
        </button>
      ))}
      {rest.length > 0 && (
        <Menu
          items={items}
          trigger={
            <button
              type="button"
              aria-label={t.more(rest.length)}
              className={cn(chip, 'shrink-0 px-3 font-medium')}
            >
              +{rest.length}
            </button>
          }
        />
      )}
    </div>
  );
}
