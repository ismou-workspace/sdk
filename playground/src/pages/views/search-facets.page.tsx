import { SearchFacets } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

function Demo() {
  const [selected, setSelected] = React.useState('all');
  return (
    <div data-tint="butter" data-on-light className="light-scene rounded-box p-7">
      <SearchFacets
        query="holidays"
        onClear={nothing}
        families={[
          { id: 'all', label: 'All', count: 28 },
          { id: 'folders', label: 'Folders', count: 2 },
          { id: 'documents', label: 'Documents', count: 17 },
          { id: 'photos', label: 'Photos', count: 9 },
          { id: 'sounds', label: 'Sounds', count: 0 },
        ]}
        selected={selected}
        onSelect={setSelected}
      />
    </div>
  );
}

export default defineEntry({
  id: 'search-facets',
  name: 'SearchFacets',
  group: 'views',
  text: 'A search opened as a page says what it looks for in a pill, and offers families with their number, one lit at a time. An empty family says zero and can’t be touched.\nOn a phone, the row slides.',
  states: [{ id: 'families', name: 'With its families', render: () => <Demo /> }],
});
