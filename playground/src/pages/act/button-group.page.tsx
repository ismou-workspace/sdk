import { Button, ButtonGroup, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'button-group',
  name: 'ButtonGroup',
  group: 'act',
  text: 'Buttons that belong together: one grey pill of 22 radius, the buttons bare inside it, the one picked lit.\nOn a phone, the same.',
  states: [
    {
      id: 'choice',
      name: 'Three of a kind',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <ButtonGroup>
            <Button variant="bare" onClick={nothing}>
              Day
            </Button>
            <Button variant="white" onClick={nothing}>
              Week
            </Button>
            <Button variant="bare" onClick={nothing}>
              Month
            </Button>
          </ButtonGroup>
        </Surface>
      ),
    },
  ],
});
