import {
  Account,
  AppPage,
  Artemis,
  ArtemisName,
  Bar,
  BarZone,
  Bubble,
  Composer,
  Directory,
  Launcher,
  List,
  PerchedArtemis,
  Reader,
  Row,
  Split,
  Thread,
  TimeGrid,
  Wall,
  Words,
  type WordsProps,
} from '@ismou-workspace/ui';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { SAMPLES } from '../samples.ts';
import { APPS } from '../samples-frame.ts';
import { day, EVENTS, nothing, WALL, WEEK } from '../samples-views.tsx';

const account = (
  <Account
    person={{ name: 'Sacha', email: 'sacha@house.example', photo: SAMPLES.poppies }}
    onSettings={nothing}
    onSignOut={nothing}
  />
);

const places = (...labels: string[]): WordsProps['places'] =>
  labels.map((label) => ({ id: label, label }));

function Template({
  app,
  tint,
  words,
  add,
  children,
}: {
  app: { id: string; name: string; app: 'mail' | 'drive' | 'calendar' | 'contacts' };
  tint: 'blue' | 'butter' | 'coral' | 'mint';
  words: WordsProps['places'];
  add: string;
  children: ReactNode;
}) {
  const [current, setCurrent] = useState(words[0]?.id ?? '');
  const [value, setValue] = useState('');
  return (
    <AppPage
      tint={tint}
      words={<Words places={words} current={current} onSelect={setCurrent} />}
      account={account}
      bar={
        <BarZone perched={<PerchedArtemis onSpeak={nothing} follows={false} />}>
          <Bar
            app={<Launcher current={app} apps={APPS} />}
            value={value}
            onValueChange={setValue}
            onSubmit={nothing}
            add={{ label: add, onAct: nothing }}
          />
        </BarZone>
      }
    >
      {children}
    </AppPage>
  );
}

function Walls() {
  return (
    <Template
      app={{ id: 'drive', name: 'Drive', app: 'drive' }}
      tint="butter"
      words={places('My Drive', 'Recent', 'Shared', 'Trash')}
      add="Add"
    >
      <Wall label="Files" items={WALL} />
    </Template>
  );
}

const mails = [
  ['Granny Odile', 'The hens are well', '8:12'],
  ['Camille', 'The cat came back', 'Yesterday'],
  ['Pornic agency', 'Your stay', 'Yesterday'],
  ['School', 'Trip to the beach', 'Monday'],
];

function Reading() {
  const [open, setOpen] = useState<string | undefined>(mails[0]?.[0]);
  return (
    <Template
      app={{ id: 'mail', name: 'Mail', app: 'mail' }}
      tint="blue"
      words={places('Inbox', 'Followed', 'Sent', 'Folders')}
      add="Write"
    >
      <Split
        onBack={() => setOpen(undefined)}
        list={
          <List>
            {mails.map(([from = '', subject, when]) => (
              <Row
                key={from}
                media={{ person: { name: from } }}
                title={from}
                detail={subject}
                end={when}
                current={open === from}
                onOpen={() => setOpen(from)}
              />
            ))}
          </List>
        }
        reading={
          open && (
            <Reader title="The hens are well">
              <p>
                They ate all the dandelions at the back. I put a dozen eggs aside, come before
                Thursday or I’ll make pancakes.
              </p>
              <img
                src={SAMPLES.meadow}
                alt=""
                className="max-h-90 w-full rounded-image object-cover"
              />
            </Reader>
          )
        }
      />
    </Template>
  );
}

function Time() {
  const [selected, setSelected] = useState(day(0));
  return (
    <Template
      app={{ id: 'calendar', name: 'Calendar', app: 'calendar' }}
      tint="coral"
      words={places('Week', 'Month', 'Coming', 'Calendars')}
      add="New event"
    >
      <TimeGrid
        className="h-160"
        days={WEEK}
        events={EVENTS}
        selected={selected}
        onSelect={setSelected}
        now={day(0, 11, 20)}
      />
    </Template>
  );
}

const people = [
  { id: 'camille', name: 'Camille', phone: '06 00 00 00 34', email: 'camille@house.example' },
  { id: 'mum', name: 'Mum', phone: '06 00 00 00 07', email: 'mum@sea.example' },
  { id: 'nadia', name: 'Nadia', phone: '06 00 00 00 72', email: 'nadia@neighbours.example' },
  { id: 'tom', name: 'Tom', phone: '06 00 00 00 51', email: 'tom@workshop.example' },
].map((person) => ({ ...person, onOpen: nothing }));

function Listing() {
  return (
    <Template
      app={{ id: 'contacts', name: 'Contacts', app: 'contacts' }}
      tint="mint"
      words={places('Close ones', 'Everyone', 'Labels')}
      add="New contact"
    >
      <Directory entries={people} />
    </Template>
  );
}

/** Her place: white, no word, no light; the bar is a composer. */
function Hers() {
  const [value, setValue] = useState('');
  return (
    <AppPage
      plain
      tint="pink"
      account={account}
      bar={
        <BarZone>
          <Composer
            value={value}
            onValueChange={setValue}
            onSend={() => setValue('')}
            onAttach={nothing}
            onDictate={nothing}
            app={
              <Launcher current={{ id: 'artemis', name: 'Artemis', app: 'artemis' }} apps={APPS} />
            }
            placeholder="Write to Artemis"
          />
        </BarZone>
      }
    >
      <div className="mx-auto flex h-[calc(100%-108px)] max-w-170 flex-col phone:h-[calc(100%-80px)]">
        <Thread>
          <Bubble from="me">when is the dog’s booster?</Bubble>
          <Bubble from="her">On 14 October. Shall I put it in your calendar?</Bubble>
          <Bubble from="me">yes</Bubble>
          <Bubble from="her">Done.</Bubble>
        </Thread>
        <div className="grid justify-items-center">
          <Artemis size={72} follows={false} />
          <ArtemisName items={[]} className="-mt-2" />
        </div>
      </div>
    </AppPage>
  );
}

/** The five page templates: one frame, one view each. */
export const TEMPLATES = [
  { id: 'wall', name: 'The wall', render: () => <Walls /> },
  { id: 'reading', name: 'Reading', render: () => <Reading /> },
  { id: 'time', name: 'Time', render: () => <Time /> },
  { id: 'list', name: 'The list', render: () => <Listing /> },
  { id: 'artemis', name: 'With Artemis', render: () => <Hers /> },
] as const;
