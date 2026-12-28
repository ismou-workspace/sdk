import { Artemis, ArtemisName } from '@ismou-workspace/ui';
import { BrainIcon, GearIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const items = [
  { id: 'search', label: 'Search the conversation', icon: MagnifyingGlassIcon, onSelect: nothing },
  { id: 'memory', label: 'What she remembers', icon: BrainIcon, onSelect: nothing },
  { id: 'settings', label: 'Her settings', icon: GearIcon, onSelect: nothing },
];

const her = (doing?: string) => (
  <div className="grid justify-items-center">
    <Artemis size={72} follows={false} />
    <ArtemisName items={items} doing={doing} className="-mt-2" />
  </div>
);

export default defineEntry({
  id: 'artemis-name',
  name: 'ArtemisName',
  group: 'artemis',
  text: 'A pill under her feet: her name at rest (32), and what she does while working (53): no dots dance in the thread. It opens what concerns her. No band behind it.\nOn a phone, the same, 8 from the top.',
  states: [
    { id: 'rest', name: 'At rest', render: () => her() },
    { id: 'working', name: 'Working', render: () => her('Reads “Vaccination book”') },
  ],
});
