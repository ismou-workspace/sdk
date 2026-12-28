import {
  Account,
  AppPage,
  Bar,
  BarZone,
  GroupTitle,
  Launcher,
  List,
  PageHead,
  PerchedArtemis,
  Row,
  Words,
} from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { APPS } from '../../samples-frame.ts';

const nothing = () => {};

const account = (
  <Account
    person={{ name: 'Sacha', email: 'sacha@house.example', photo: SAMPLES.poppies }}
    onSettings={nothing}
    onSignOut={nothing}
  />
);

const bar = (
  <BarZone perched={<PerchedArtemis onSpeak={nothing} follows={false} />}>
    <Bar
      app={<Launcher current={{ id: 'mail', name: 'Mail', app: 'mail' }} apps={APPS} />}
      value=""
      onValueChange={nothing}
      onSubmit={nothing}
      add={{ label: 'Write', onAct: nothing }}
    />
  </BarZone>
);

const things = (
  <>
    <GroupTitle>Today</GroupTitle>
    <List>
      {Array.from({ length: 9 }, (_, index) => (
        <Row
          key={index}
          media={{ person: { name: `Neighbour ${index}` } }}
          title={`Neighbour ${index}`}
          detail="The hens are well"
          onOpen={nothing}
        />
      ))}
    </List>
  </>
);

function Places() {
  const [current, setCurrent] = React.useState('inbox');
  return (
    <AppPage
      tint="blue"
      words={
        <Words
          current={current}
          onSelect={setCurrent}
          places={[
            { id: 'inbox', label: 'Inbox' },
            { id: 'followed', label: 'Followed' },
            { id: 'sent', label: 'Sent' },
          ]}
        />
      }
      account={account}
      bar={bar}
    >
      {things}
    </AppPage>
  );
}

export default defineEntry({
  id: 'app-page',
  name: 'AppPage',
  group: 'frame',
  text: 'The one page frame: the tint’s light in the first 340, the places or the thing’s name, the account’s photo, one’s things, and the bar. No sidebar.\nOn a phone, the same, 16 from the edges.',
  states: [
    { id: 'places', name: 'With its places', overlay: true, render: () => <Places /> },
    {
      id: 'thing',
      name: 'Inside a thing',
      overlay: true,
      render: () => (
        <AppPage
          tint="butter"
          head={<PageHead title="August in Pornic" onBack={nothing} account={account} />}
          bar={bar}
        >
          {things}
        </AppPage>
      ),
    },
    {
      id: 'plain',
      name: 'White: with her',
      overlay: true,
      render: () => (
        <AppPage plain account={account} bar={bar}>
          <p>Where one talks with her, the page is white.</p>
        </AppPage>
      ),
    },
  ],
});
