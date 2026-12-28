import { BranchPager } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [index, setIndex] = React.useState(1);
  return (
    <div className="flex flex-col">
      <BranchPager index={index} count={2} onSelect={setIndex} />
    </div>
  );
}

export default defineEntry({
  id: 'branch-pager',
  name: 'BranchPager',
  group: 'artemis',
  text: 'Editing a message or asking again opens another way on; the former stays: “1 of 2”. Arrows of 32, 44 to touch.',
  states: [{ id: 'two', name: 'Two ways on', render: () => <Demo /> }],
});
