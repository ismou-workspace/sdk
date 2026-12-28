import { Button } from '@ismou-workspace/ui';
import { PlusIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const row = 'flex flex-wrap items-center gap-3';

export default defineEntry({
  id: 'button',
  name: 'Button',
  group: 'act',
  text: 'One verb, nothing else. Ink for the one action of a surface, the app’s tint for the second, mist for the rest; pale red warns. 44 high, radius 22, 20 aside; 56 alone at the bottom of a screen; 32 in a row (44 to touch); pressed, 97 %.\nOn a phone, in a dialog: 56 high, full width.',
  states: [
    {
      id: 'variants',
      name: 'Variants',
      render: () => (
        <div data-screen data-tint="coral" className={row}>
          <Button variant="ink">Send</Button>
          <Button variant="tint">Share</Button>
          <Button>Cancel</Button>
          <Button variant="danger">Delete</Button>
          <Button icon={PlusIcon}>Add</Button>
          <Button variant="white" className="shadow-rest">
            Share
          </Button>
          <Button variant="bare">Not now</Button>
        </div>
      ),
    },
    {
      id: 'sizes',
      name: 'Sizes',
      render: () => (
        <div className="grid gap-3">
          <div data-screen className={row}>
            <Button variant="ink" size="large">
              Start
            </Button>
          </div>
          <div className={row}>
            <Button>Answer</Button>
            <Button size="small">Follow</Button>
          </div>
          <Button wide>Full width</Button>
        </div>
      ),
    },
    {
      id: 'states',
      name: 'Busy and unavailable',
      render: () => (
        <div className={row}>
          <span data-screen>
            <Button variant="ink" busy>
              Sending
            </Button>
          </span>
          <Button disabled>Send</Button>
          <Button href="#button">A link</Button>
        </div>
      ),
    },
  ],
});
