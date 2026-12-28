import { AppPage, Wall, Words } from '@ismou-workspace/ui';
import { Mockup } from '@ismou-workspace/ui/showcase';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing, WALL } from '../../samples-views.tsx';

const app = (
  <AppPage
    tint="butter"
    className="h-full"
    words={
      <Words
        current="recent"
        onSelect={nothing}
        places={[
          { id: 'recent', label: 'Recent' },
          { id: 'shared', label: 'Shared' },
        ]}
      />
    }
  >
    <Wall label="Files" items={WALL} />
  </AppPage>
);

export default defineEntry({
  id: 'mockup',
  name: 'Mockup',
  group: 'showcase',
  text: 'To show an app, the app itself, in a window (radius 28) or a phone (36, 360 × 740): no device frame, no browser bar, no screenshot.\nOn a phone, the phones slide in a row.',
  states: [
    {
      id: 'window',
      name: 'A window',
      render: () => <Mockup label="Ismou Drive in a window">{app}</Mockup>,
    },
    {
      id: 'phones',
      name: 'Phones',
      render: () => (
        <Mockup.Row label="Ismou on a phone">
          <Mockup kind="phone" label="Ismou Drive on a phone">
            {app}
          </Mockup>
          <Mockup kind="phone" label="Another phone">
            {app}
          </Mockup>
        </Mockup.Row>
      ),
    },
  ],
});
