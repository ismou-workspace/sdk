import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import * as React from 'react';

/** What is held: a thing of an app, named for the pointer and screen readers. */
export interface Held {
  id: string;
  label: string;
}

const HeldContext = React.createContext<Held | undefined>(undefined);

/** The thing being held, if any: the bar gives its place to `DropBar` meanwhile. */
export function useHeld(): Held | undefined {
  return React.useContext(HeldContext);
}

export interface DragAreaProps {
  /** A thing was let go on a place of the bar. */
  onDrop: (thing: Held, place: string) => void;
  children: React.ReactNode;
}

/**
 * Lets things be held and dropped on the places of a `DropBar`: after a few pixels with a mouse, a
 * long press with a finger. Dropped anywhere else, nothing moves.
 */
export function DragArea({ onDrop, children }: DragAreaProps) {
  const [held, setHeld] = React.useState<Held>();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setHeld(active.data.current as Held)}
      onDragCancel={() => setHeld(undefined)}
      onDragEnd={({ active, over }: DragEndEvent) => {
        setHeld(undefined);
        if (over) onDrop(active.data.current as Held, String(over.id));
      }}
    >
      <HeldContext.Provider value={held}>{children}</HeldContext.Provider>
      <DragOverlay dropAnimation={null} className="cursor-grabbing">
        {held && (
          <div className="flex h-11 w-max max-w-70 items-center rounded-full bg-ink px-5 font-medium text-white">
            <span className="truncate">{held.label}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/** Makes an element holdable: give it `ref` and `props`. While held, it fades where it is. */
export function useDrag(thing: Held, { disabled = false }: { disabled?: boolean } = {}) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: thing.id,
    data: thing,
    disabled,
  });
  return {
    ref: setNodeRef,
    held: isDragging,
    props: {
      ...listeners,
      draggable: false,
      // A link or an image would start the browser's own drag instead.
      onDragStart: (event: React.DragEvent) => event.preventDefault(),
      'data-held': isDragging || undefined,
    },
  };
}

/** Makes an element a place things are dropped on: give it `ref`. Its id is unique on the page. */
export function useDropPlace(id: string, { disabled = false }: { disabled?: boolean } = {}) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled });
  return { ref: setNodeRef, aimed: isOver };
}
