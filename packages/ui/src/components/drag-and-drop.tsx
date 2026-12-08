import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  type Modifier,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDndContext,
  useDndMonitor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { SharedMessages } from '@ismou-workspace/translations';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';

/** What is being dragged: an entity, described well enough to show and announce it. */
export interface DragItem {
  /** The entity type, checked by drop targets (`'contact'`). */
  type: string;
  id: string;
  /** Its name, shown beside the pointer and read by screen readers. */
  label: string;
  /** A small visual shown before the label while dragging, e.g. an avatar. */
  preview?: React.ReactNode;
}

/** What a drop target keeps in dnd-kit's `data`: read when an item is over it or dropped. */
interface DropTargetData {
  label: string;
  accepts: (item: DragItem) => boolean;
  onDrop: (item: DragItem) => void;
}

function dragItemOf(data: unknown): DragItem | undefined {
  return (data as { item?: DragItem } | undefined)?.item;
}

function dropTargetOf(data: unknown): DropTargetData | undefined {
  return (data as { target?: DropTargetData } | undefined)?.target;
}

/** Where the dragging started inside the item, to keep the preview by the pointer. */
function pointerOf(event: Event | null): { x: number; y: number } | undefined {
  if (!event) return undefined;
  if ('touches' in event) {
    const touch = (event as TouchEvent).touches[0];
    return touch && { x: touch.clientX, y: touch.clientY };
  }
  if ('clientX' in event) {
    const { clientX, clientY } = event as MouseEvent;
    return { x: clientX, y: clientY };
  }
  return undefined;
}

/** The preview starts where the dragged element was: move it to just below-right of the pointer. */
const followPointer: Modifier = ({ transform, activatorEvent, activeNodeRect }) => {
  const pointer = pointerOf(activatorEvent);
  if (!pointer || !activeNodeRect) return transform;
  return {
    ...transform,
    x: transform.x + pointer.x - activeNodeRect.left + 12,
    y: transform.y + pointer.y - activeNodeRect.top + 12,
  };
};

/**
 * Cancels the click the browser sends when the button is released at the end of a drag.
 * dnd-kit only stops its propagation: React never sees it, so a router `<Link>` under it doesn't
 * handle it, and the browser follows the link itself (a full page load).
 */
function swallowNextClick() {
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  // The click, if any, comes right after the release: a later, real click must go through.
  setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
}

/** What screen readers hear as an item is dragged, in the language spoken. */
function announcements(t: SharedMessages['ui']['dragAndDrop']): Announcements {
  const nameOf = (data: unknown) => dragItemOf(data)?.label ?? t.item;
  return {
    onDragStart: ({ active }) => t.pickedUp(nameOf(active.data.current)),
    onDragOver: ({ active, over }) => {
      const item = dragItemOf(active.data.current);
      const target = dropTargetOf(over?.data.current);
      if (!item || !target) return undefined;
      return target.accepts(item)
        ? t.over(item.label, target.label)
        : t.notAccepted(item.label, target.label);
    },
    onDragEnd: ({ active, over }) => {
      const item = dragItemOf(active.data.current);
      const target = dropTargetOf(over?.data.current);
      if (!item) return undefined;
      return target?.accepts(item) ? t.droppedOn(item.label, target.label) : t.dropped(item.label);
    },
    onDragCancel: ({ active }) => t.cancelled(nameOf(active.data.current)),
  };
}

/**
 * Lets the entities of an app be dragged onto drop targets (`useDragSource`, `useDropTarget`).
 * `AppFrame` mounts it around the whole app. A drag starts once the pointer moves a few pixels,
 * or after a long press on touch screens, so clicks and scrolling stay as they were.
 */
export function DragDropProvider({ children }: { children: React.ReactNode }) {
  const t = useSharedMessages().ui.dragAndDrop;
  const accessibility = React.useMemo(() => ({ announcements: announcements(t) }), [t]);
  const [dragged, setDragged] = React.useState<DragItem>();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    setDragged(dragItemOf(active.data.current));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    swallowNextClick();
    setDragged(undefined);
    const item = dragItemOf(active.data.current);
    const target = dropTargetOf(over?.data.current);
    if (item && target?.accepts(item)) target.onDrop(item);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={accessibility}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        swallowNextClick();
        setDragged(undefined);
      }}
    >
      {children}
      <DragOverlay dropAnimation={null} modifiers={[followPointer]} className="cursor-grabbing">
        {dragged && (
          <div className="pointer-events-none inline-flex max-w-64 items-center gap-2 rounded-full border bg-popover py-1 pr-3.5 pl-1 text-popover-foreground text-sm shadow-lg">
            {dragged.preview}
            <span className="truncate font-medium">{dragged.label}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

export interface DragSourceOptions {
  /** Not draggable, e.g. when the account may not move it. */
  disabled?: boolean;
  /**
   * The drag starts: e.g. an item dragged while not picked becomes the only one picked, as in a
   * mail client, so what moves is what shows picked.
   */
  onStart?: () => void;
}

/**
 * Makes an element draggable as `item`: spread `props` on it and give it `ref`. Works on links:
 * the browser's own link dragging is turned off.
 */
export function useDragSource(
  item: DragItem,
  { disabled = false, onStart }: DragSourceOptions = {},
) {
  const id = `${item.type}:${item.id}`;
  const { setNodeRef, listeners, isDragging } = useDraggable({ id, data: { item }, disabled });
  useDndMonitor({
    onDragStart: ({ active }) => {
      if (active.id === id) onStart?.();
    },
  });
  return {
    ref: setNodeRef,
    isDragging,
    props: {
      ...listeners,
      draggable: false,
      // A link (or an image inside) would start the browser's own drag instead.
      onDragStart: (event: React.DragEvent) => event.preventDefault(),
      'data-dragging': isDragging || undefined,
    },
  };
}

export interface DropTargetOptions {
  /** Unique among the drop targets on screen. */
  id: string;
  /** Its name, read by screen readers ("Jane is over Friends"). */
  label: string;
  /** Whether `item` may be dropped here; others are ignored and the target stays unmarked. */
  accepts: (item: DragItem) => boolean;
  onDrop: (item: DragItem) => void;
}

/** What a drop target shows: `available` while an item it accepts is dragged, `over` above it. */
export type DropState = 'available' | 'over';

/**
 * The look of every drop target, keyed on `data-drop={state}`: outlined while an item it accepts
 * is dragged, tinted while that item is over it.
 */
export const DROP_TARGET_CLASS_NAME =
  'data-[drop=available]:ring-1 data-[drop=available]:ring-primary/35 data-[drop=available]:ring-inset data-[drop=over]:bg-primary-soft data-[drop=over]:text-foreground data-[drop=over]:ring-2 data-[drop=over]:ring-primary data-[drop=over]:ring-inset';

/**
 * Makes an element a drop target: give it `ref`, and `data-drop={state}` to style it
 * (`SidebarNavItem` takes `dropState`).
 */
export function useDropTarget({ id, label, accepts, onDrop }: DropTargetOptions) {
  const { active } = useDndContext();
  const dragged = dragItemOf(active?.data.current);
  const accepted = dragged !== undefined && accepts(dragged);
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { target: { label, accepts, onDrop } satisfies DropTargetData },
  });
  const state: DropState | undefined = !accepted ? undefined : isOver ? 'over' : 'available';
  return { ref: setNodeRef, state };
}
