import {
  BrowserPopup,
  Button,
  ExtensionIcon,
  ExtensionSetup,
  List,
  Row,
  Surface,
} from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'browser-popup',
  name: 'BrowserPopup, ExtensionIcon, ExtensionSetup',
  group: 'pass',
  text: 'A whole app 380 wide, 580 high, radius 36: its words, its list, its bar. The icon counts the site’s logins, bears a padlock when locked. The first time, three numbered steps.\nNone on a phone, the app takes over.',
  phone: false,
  states: [
    {
      id: 'popup',
      name: 'Popup',
      render: () => (
        <BrowserPopup
          className="mx-auto"
          words={
            <div className="flex gap-4">
              <Button variant="bare">This site</Button>
              <Button variant="bare">All</Button>
            </div>
          }
          bar={
            <Surface padding="none" className="flex justify-end rounded-full p-1.5">
              <Button variant="ink">Add</Button>
            </Surface>
          }
        >
          <Surface padding="rows">
            <List>
              <Row
                media={{ person: { name: 'Town' } }}
                title="Town hall"
                detail="sacha.m"
                end={
                  <Button size="small" variant="tint">
                    Fill
                  </Button>
                }
              />
            </List>
          </Surface>
        </BrowserPopup>
      ),
    },
    {
      id: 'icon',
      name: 'Icon',
      render: () => (
        <div className="flex justify-center gap-8 pt-4">
          <ExtensionIcon />
          <ExtensionIcon count={2} />
          <ExtensionIcon locked />
        </div>
      ),
    },
    {
      id: 'setup',
      name: 'No vault yet',
      render: () => <ExtensionSetup className="mx-auto" onCreate={() => undefined} />,
    },
  ],
});
