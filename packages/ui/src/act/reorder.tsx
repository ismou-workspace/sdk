import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon, ArrowUpIcon, DotsSixVerticalIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { IconButton } from './icon-button.tsx';

export interface ReorderItem {
  id: string;
  /** Its name, for the buttons and screen readers. */
  label: string;
}

export interface ReorderProps<T extends ReorderItem> {
  items: T[];
  /** The ids in their new order. */
  onReorder: (ids: string[]) => void;
  /** What a line shows; its name by default. */
  renderItem?: (item: T) => React.ReactNode;
  className?: string;
}

/** A list put in order: by its handle (pointer or keyboard), or one step up or down. */
export function Reorder<T extends ReorderItem>({
  items,
  onReorder,
  renderItem,
  className,
}: ReorderProps<T>) {
  const t = useSharedMessages().ui.reorder;
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map((item) => item.id);
  const name = (id: unknown) => items.find((item) => item.id === id)?.label ?? '';
  const place = (id: unknown) => ids.indexOf(String(id)) + 1;
  const move = (from: number, to: number) => onReorder(arrayMove(ids, from, to));

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) {
          move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
        }
      }}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => t.pickedUp(name(active.id)),
          onDragOver: ({ active, over }) =>
            over ? t.at(name(active.id), place(over.id), ids.length) : '',
          onDragEnd: ({ active, over }) =>
            t.dropped(name(active.id), place(over?.id ?? active.id), ids.length),
          onDragCancel: ({ active }) => t.cancelled(name(active.id)),
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className={cn('grid gap-1', className)}>
          {items.map((item, index) => (
            <Line
              key={item.id}
              item={item}
              first={index === 0}
              last={index === items.length - 1}
              onStep={(step) => move(index, index + step)}
            >
              {renderItem?.(item) ?? item.label}
            </Line>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function Line({
  item,
  first,
  last,
  onStep,
  children,
}: {
  item: ReorderItem;
  first: boolean;
  last: boolean;
  onStep: (step: -1 | 1) => void;
  children: React.ReactNode;
}) {
  const t = useSharedMessages().ui.reorder;
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex min-h-14 items-center gap-1 rounded-inner py-1.5 pr-1.5 pl-3',
        isDragging && 'relative z-local-2 bg-white shadow-float',
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <IconButton
        icon={ArrowUpIcon}
        weight="bold"
        label={t.up(item.label)}
        disabled={first}
        onClick={() => onStep(-1)}
      />
      <IconButton
        icon={ArrowDownIcon}
        weight="bold"
        label={t.down(item.label)}
        disabled={last}
        onClick={() => onStep(1)}
      />
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t.move(item.label)}
        className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-grey active:cursor-grabbing"
      >
        <DotsSixVerticalIcon aria-hidden weight="bold" className="size-5" />
      </button>
    </li>
  );
}
