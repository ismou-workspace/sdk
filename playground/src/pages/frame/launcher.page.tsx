import { Bar, BarZone, Launcher } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { APPS, DRIVE } from '../../samples-frame.ts';

const nothing = () => {};
const bar = (open: boolean, apps = APPS) => (
  <BarZone>
    <Bar
      app={<Launcher current={DRIVE} apps={apps} {...(open && { open })} />}
      value=""
      onValueChange={nothing}
      onSubmit={nothing}
    />
  </BarZone>
);

export default defineEntry({
  id: 'launcher',
  name: 'Launcher',
  group: 'frame',
  text: 'The bar’s left button carries the app’s icon, its name and two chevrons. It opens the apps just above it: Artemis first, Settings last. Icons of 56, corners at 27 %.\nOn a phone the name goes, the chevrons stay; four apps a row.',
  states: [
    { id: 'open', name: 'Open', overlay: true, render: () => bar(true) },
    { id: 'closed', name: 'Closed', overlay: true, render: () => bar(false) },
    {
      id: 'alone',
      name: 'Before the core answers: this app alone',
      overlay: true,
      render: () => bar(true, [APPS[4] as (typeof APPS)[number]]),
    },
  ],
});
