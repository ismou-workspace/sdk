import { CopySecretButton, PassLine, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'pass-line',
  name: 'PassLine, CopySecretButton',
  group: 'pass',
  text: 'A line of a sheet of Pass: the name over the value, the buttons at the end. A press on the words copies; so does the button, which shows a tick for two seconds.',
  states: [
    {
      id: 'lines',
      name: 'Lines',
      render: () => (
        <Surface padding="rows">
          <PassLine label="Username" value="sacha.m" onPress={() => undefined}>
            <CopySecretButton value="sacha.m" label="Copy the username" />
          </PassLine>
          <PassLine label="Note" value={'Second floor,\nthe blue door.'} long />
        </Surface>
      ),
    },
  ],
});
