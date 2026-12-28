import { Button, Tooltip } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'tooltip',
  name: 'Tooltip',
  group: 'show',
  text: 'A round button’s name and its shortcut: ink, 32 high, 8 from the button.\nNone on a phone.',
  phone: false,
  states: [
    {
      id: 'open',
      name: 'Shown',
      render: () => (
        <div className="grid justify-items-center pt-16">
          <Tooltip label="Display" shortcut="D" open>
            <Button>Display</Button>
          </Tooltip>
        </div>
      ),
    },
  ],
});
