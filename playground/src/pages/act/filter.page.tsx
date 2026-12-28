import { Display, Filter, FilterTags, useSourceFilterItems } from '@ismou-workspace/ui';
import { GoogleLogoIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const KINDS = [
  { value: 'photos', label: 'Photos' },
  { value: 'documents', label: 'Documents' },
  { value: 'sounds', label: 'Sounds' },
  { value: 'shared', label: 'Shared' },
  { value: 'videos', label: 'Videos' },
  { value: 'forms', label: 'Forms' },
];

function Kinds() {
  const [lit, setLit] = React.useState(['photos']);
  return (
    <Filter
      label="Kinds"
      options={KINDS}
      value={lit}
      onToggle={(one) =>
        setLit((now) => (now.includes(one) ? now.filter((v) => v !== one) : [...now, one]))
      }
    />
  );
}

function Sources({ open = false }: { open?: boolean }) {
  const [source, setSource] = React.useState('google');
  const items = useSourceFilterItems(
    [{ id: 'google', label: 'Google', icon: GoogleLogoIcon }],
    source,
    setSource,
  );
  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Display items={items} active={source !== 'all'} {...(open && { open })} />
      </div>
      <FilterTags
        tags={
          source === 'all'
            ? []
            : [
                {
                  id: source,
                  label: 'Google',
                  icon: GoogleLogoIcon,
                  onRemove: () => setSource('all'),
                },
              ]
        }
      />
    </div>
  );
}

export default defineEntry({
  id: 'filter',
  name: 'Filter, FilterTags, Display',
  group: 'act',
  text: 'Pills one lights to see fewer things: lit, ink. 32 high (44 to touch), 8 apart. A filter chosen in Display shows as a white pill under the words with a cross, and Display’s icon fills.\nOn a phone, one row that slides, never two.',
  states: [
    { id: 'pills', name: 'Pills', render: () => <Kinds /> },
    { id: 'tags', name: 'Chosen in Display', render: () => <Sources /> },
    { id: 'open', name: 'Display, open', overlay: true, render: () => <Sources open /> },
  ],
});
