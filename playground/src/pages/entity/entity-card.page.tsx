import { EntityCard } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

const cards = [
  {
    shape: 'record' as const,
    type: 'garden.plant',
    typeLabel: 'Plant',
    title: 'Tomatoes',
    subtitle: 'South bed',
    icon: 'plant',
    status: { tone: 'success' as const, label: 'Ripe' },
    facts: [{ label: 'Planted', value: 'April' }],
  },
  {
    shape: 'event' as const,
    type: 'calendar.event',
    typeLabel: 'Event',
    title: 'Vet',
    start: '2026-08-24T09:00:00',
    end: '2026-08-24T10:00:00',
    place: 'Station street',
    tint: 'lilac' as const,
  },
  {
    shape: 'message' as const,
    type: 'mail.message',
    typeLabel: 'Mail',
    from: 'Pornic agency',
    subject: 'Your stay',
    excerpt: 'The keys are in the box left of the gate.',
    date: '2026-08-23T17:40:00',
    unread: true,
    attachments: [{ name: 'lease.pdf' }],
  },
  {
    shape: 'person' as const,
    type: 'contacts.contact',
    typeLabel: 'Contact',
    name: 'Camille',
    email: 'camille@maison.example',
    phone: '06 00 00 00 12',
  },
  {
    shape: 'file' as const,
    type: 'drive.file',
    typeLabel: 'File',
    name: 'The cove.jpg',
    contentType: 'image/jpeg',
    size: 3_100_000,
    preview: SAMPLES.sea,
  },
  {
    shape: 'note' as const,
    type: 'notes.note',
    typeLabel: 'Note',
    title: 'Suitcase for Pornic',
    excerpt: 'Sun cream, dog bowl, landing net.',
    tint: 'peach' as const,
  },
  { shape: 'plain' as const, type: 'garden.tool', typeLabel: 'Tool', title: 'Rake' },
];

export default defineEntry({
  id: 'entity-card',
  name: 'EntityCard',
  group: 'entity',
  text: 'What a thing of any app is: its type’s label and its shape’s icon (a record names its own), then what the shape carries. A type has no icon of its own.',
  states: [
    {
      id: 'shapes',
      name: 'Every shape',
      render: () => (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] items-start gap-4">
          {cards.map((card) => (
            <EntityCard key={card.shape} card={card} onOpen={nothing} />
          ))}
        </div>
      ),
    },
  ],
});
