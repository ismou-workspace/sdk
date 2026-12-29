import {
  Badge,
  Button,
  Segments,
  Select,
  SettingColumns,
  SettingGroup,
  SettingRow,
  Switch,
} from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const times = ['8 seconds', '15 seconds', '30 seconds'].map((label) => ({ value: label, label }));
const ways = [
  { value: 'side', label: 'Beside' },
  { value: 'full', label: 'Full' },
];

function Sets() {
  const [time, setTime] = useState('8 seconds');
  const [way, setWay] = useState('side');
  return (
    <div className="mx-auto grid w-[min(520px,100%)] gap-5">
      <SettingGroup label="Mail">
        <SettingRow
          title="Undo a send"
          end={
            <Select
              shape="pill"
              label="Undo a send"
              value={time}
              options={times}
              onChange={setTime}
            />
          }
        />
        <SettingRow
          title="Open a mail"
          end={<Segments label="Open a mail" options={ways} value={way} onChange={setWay} />}
        />
        <Switch
          className="px-5"
          label="Pictures from elsewhere"
          hint="Ismou fetches them, the sender learns nothing"
          defaultChecked
        />
      </SettingGroup>
    </div>
  );
}

export default defineEntry({
  id: 'setting-row',
  name: 'SettingRow, SettingGroup',
  group: 'show',
  text: 'The same line sets, writes, opens a page or acts: 56 at least, a rule between two, a picture on all rows of a group or on none. A chevron opens, none acts, a state is a badge, the serious one is last, in red. Label left, value right, nothing to save.\nOn a phone, the list, then the page.',
  states: [
    { id: 'sets', name: 'Sets', render: () => <Sets /> },
    {
      id: 'columns',
      name: 'Groups in columns',
      render: () => (
        <SettingColumns>
          <SettingGroup label="Mail">
            <SettingRow title="Open a mail" end={<Badge tone="success">Full</Badge>} />
            <SettingRow title="Undo a send" detail="8 seconds" onOpen={() => undefined} />
          </SettingGroup>
          <SettingGroup label="Calendar">
            <SettingRow title="Week starts on" end="Monday" onOpen={() => undefined} />
          </SettingGroup>
          <SettingGroup label="Contacts">
            <SettingRow title="Sort by" end="Surname" onOpen={() => undefined} />
          </SettingGroup>
        </SettingColumns>
      ),
    },
    {
      id: 'opens',
      name: 'Opens and acts',
      render: () => (
        <div className="mx-auto grid w-[min(520px,100%)] gap-5">
          <SettingGroup>
            <SettingRow
              media={{ icon: 'house-simple' }}
              title="At home"
              detail="38 GB of 200"
              onOpen={() => undefined}
            />
            <SettingRow
              media={{ icon: 'cloud' }}
              title="Google"
              detail="Mail, calendars, contacts, files"
              end={<Badge tone="success">Linked</Badge>}
              onOpen={() => undefined}
            />
            <SettingRow
              media={{ icon: 'envelope-simple' }}
              title="Choir mailbox"
              detail="No answer since yesterday"
              end={<Badge tone="danger">To check</Badge>}
              onOpen={() => undefined}
            />
          </SettingGroup>
          <SettingGroup>
            <SettingRow
              title="Lou’s tablet"
              detail="Safari, twelve days ago"
              end={<Button size="small">Sign out</Button>}
            />
            <SettingRow title="Delete my account" danger onAct={() => undefined} />
          </SettingGroup>
        </div>
      ),
    },
  ],
});
