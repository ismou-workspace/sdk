import { TimeGrid } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { day, EVENTS, WEEK } from '../../samples-views.tsx';

function Demo() {
  const [events, setEvents] = React.useState(EVENTS);
  const [selected, setSelected] = React.useState(day(0));
  return (
    <TimeGrid
      className="h-140"
      days={WEEK}
      events={events}
      selected={selected}
      onSelect={setSelected}
      now={day(0, 11, 20)}
      onCreate={(start, end) =>
        setEvents((current) => [
          ...current,
          {
            id: String(start.getTime()),
            title: 'New moment',
            tint: 'butter',
            start,
            end,
            movable: true,
            onOpen: () => {},
          },
        ])
      }
      onMove={(moved, start, end) =>
        setEvents((current) =>
          current.map((event) => (event.id === moved.id ? { ...event, start, end } : event)),
        )
      }
    />
  );
}

export default defineEntry({
  id: 'time-grid',
  name: 'TimeGrid',
  group: 'views',
  text: 'Drag in a column to create, pull the edge to stretch, take the block to move. The line of ink is now. Hours column 52, days 8 apart, radius 20, 14 when short.\nOn a phone, one day, swiped to the next; the week stays on top.',
  states: [{ id: 'week', name: 'A week', render: () => <Demo /> }],
});
