import { PermissionRow, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

export default defineEntry({
  id: 'permission-row',
  name: 'PermissionRow',
  group: 'entity',
  text: 'A verb, then one line of what it allows. The apps it will speak to show their icon (28). No code name, even small.',
  states: [
    {
      id: 'rows',
      name: 'Rights',
      render: () => (
        <Surface>
          <ul>
            <PermissionRow
              label="Read your moments"
              description="To remind you of the watering"
              icon="calendar-blank"
              apps={[{ name: 'Calendar', icon: SAMPLES.sea }]}
            />
            <PermissionRow
              label="Remind birthdays"
              description="Send notifications"
              icon="bell"
              isNew
            />
          </ul>
        </Surface>
      ),
    },
  ],
});
