import {
  Bar,
  BarZone,
  Launcher,
  PerchedArtemis,
  Results,
  SelectionBar,
  Toasts,
  useResultsKeys,
} from '@ismou-workspace/ui';
import { FolderSimpleIcon, TrashIcon, UserPlusIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { ADD, APPS, DRIVE, RESULTS } from '../../samples-frame.ts';

const nothing = () => {};

function Demo({
  text = '',
  unavailable,
  open = false,
}: {
  text?: string;
  unavailable?: string;
  open?: boolean;
}) {
  const [value, setValue] = React.useState(text);
  const [asking, setAsking] = React.useState(false);
  const groups = !asking && value ? RESULTS : [];
  const keys = useResultsKeys({ query: value, groups, onOpen: nothing, onAsk: nothing });
  return (
    <BarZone
      above={
        open &&
        value && (
          <Results
            query={value}
            groups={groups}
            selected={keys.selected}
            onSelect={keys.setSelected}
            onOpen={nothing}
            onAsk={nothing}
            id="results"
          />
        )
      }
      perched={
        <PerchedArtemis
          state={unavailable ? 'asleep' : asking ? 'listens' : 'waits'}
          typed={value.length}
          onSpeak={() => setAsking(true)}
        />
      }
    >
      <Bar
        app={<Launcher current={DRIVE} apps={APPS} />}
        value={value}
        onValueChange={setValue}
        onSubmit={() => setValue('')}
        add={{ label: 'Add', items: ADD }}
        {...(asking && { placeholder: 'Tell me' })}
        {...(unavailable !== undefined && { unavailable })}
        field={{ onKeyDown: keys.onKeyDown, onBlur: () => setAsking(false) }}
      />
    </BarZone>
  );
}

export default defineEntry({
  id: 'bar',
  name: 'Bar, BarZone, PerchedArtemis',
  group: 'frame',
  text: 'The one place to search, ask, add and change app. It never moves. 56 high, radius 28, 680 wide at most, 20 from the bottom. Left the app, right the one ink button: a plus at rest, an arrow once writing. A ring of ink while writing; “/” and Ctrl K reach it.\nOn a phone, 8 from the edges and the bottom, carried by the keyboard.',
  states: [
    { id: 'rest', name: 'At rest', overlay: true, render: () => <Demo /> },
    { id: 'writing', name: 'Writing', overlay: true, render: () => <Demo text="ch" /> },
    {
      id: 'results',
      name: 'With its results',
      overlay: true,
      render: () => <Demo text="ch" open />,
    },
    {
      id: 'unavailable',
      name: 'Search not available',
      overlay: true,
      render: () => <Demo unavailable="Search isn’t available right now" />,
    },
    {
      id: 'selection',
      name: 'The selection takes its place',
      overlay: true,
      render: () => (
        <BarZone>
          <SelectionBar
            count={3}
            actions={[
              { id: 'share', label: 'Share', icon: UserPlusIcon, onAct: nothing },
              { id: 'move', label: 'Move', icon: FolderSimpleIcon, onAct: nothing },
              { id: 'trash', label: 'Trash', icon: TrashIcon, onAct: nothing },
            ]}
            onDone={nothing}
          />
        </BarZone>
      ),
    },
    {
      id: 'message',
      name: 'A message above it',
      overlay: true,
      render: () => (
        <BarZone
          above={
            <Toasts
              toast={{ id: '1', text: 'Note in the trash', onUndo: nothing }}
              onDismiss={nothing}
            />
          }
          perched={<PerchedArtemis onSpeak={nothing} follows={false} />}
        >
          <Bar
            value=""
            onValueChange={nothing}
            onSubmit={nothing}
            add={{ label: 'Add', onAct: nothing }}
          />
        </BarZone>
      ),
    },
  ],
});
