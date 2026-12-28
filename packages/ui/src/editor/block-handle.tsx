import { useSharedMessages } from '@ismou-workspace/translations/react';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';

export interface BlockHandleProps
  extends Pick<React.ComponentProps<'button'>, 'draggable' | 'onDragStart' | 'onDragEnd'> {
  /** The block's first line, in the editor's box. */
  top: number;
  /** What the block can become, and what can be done to it. */
  items: MenuItem[];
  className?: string;
}

/**
 * The handle in the margin of the block under the pointer: pulled, it moves it; pressed, it offers
 * to transform it. A phone has none (the editor's plus stands for it).
 */
export function BlockHandle({ top, items, className, ...drag }: BlockHandleProps) {
  const t = useSharedMessages().ui.editor;
  const [open, setOpen] = React.useState(false);
  return (
    <Menu
      items={items}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <IconButton
          icon={DotsSixVerticalIcon}
          weight="bold"
          label={t.block}
          size="small"
          // Opened by a press that ends, not one that starts: the block can be pulled.
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => setOpen(true)}
          style={{ top }}
          {...drag}
          className={cn('absolute -left-10 cursor-grab text-grey phone:hidden', className)}
        />
      }
    />
  );
}
