import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowSquareOutIcon, CloudIcon, type Icon, PencilSimpleIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

export interface OriginRowsProps {
  /** Where the thing is kept: "Nextcloud, added 5 months ago". */
  where: React.ReactNode;
  whereIcon?: Icon;
  /** Opens it there; absent at home. */
  onOpen?: () => void;
  /** The place's name, for the arrow. */
  place?: string;
  /** What one may do with it. */
  access: React.ReactNode;
  accessIcon?: Icon;
  className?: string;
}

function Line({
  icon: Drawing,
  label,
  children,
  end,
}: {
  icon: Icon;
  label: string;
  children: React.ReactNode;
  end?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 border-line py-2 not-first:border-t">
      <span className="-ml-2 grid size-11 shrink-0 place-items-center">
        <Drawing aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <small className="block text-grey text-small on-light:text-ink">{label}</small>
        <div className="wrap-anywhere">{children}</div>
      </div>
      {end}
    </div>
  );
}

/** At the foot of a thing: where it is kept, then what one may do with it. Always in this order. */
export function OriginRows({
  where,
  whereIcon = CloudIcon,
  onOpen,
  place,
  access,
  accessIcon = PencilSimpleIcon,
  className,
}: OriginRowsProps) {
  const t = useSharedMessages().ui.originRows;
  return (
    <div className={cn('px-3', className)}>
      <Line
        icon={whereIcon}
        label={t.from}
        end={
          onOpen &&
          place !== undefined && (
            <IconButton icon={ArrowSquareOutIcon} label={t.open(place)} onClick={onOpen} />
          )
        }
      >
        {where}
      </Line>
      <Line icon={accessIcon} label={t.access}>
        {access}
      </Line>
    </div>
  );
}
