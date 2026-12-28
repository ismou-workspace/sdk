import { ExpiringCode, SecretRow, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const sheet = (seconds: number) => (
  <Surface className="mx-auto w-[min(440px,100%)]">
    <SecretRow label="Password" value="violin-orchard-lamp" onEnlarge={() => undefined} />
    <ExpiringCode label="One-time code" code="151786" until={seconds * 1000} now={0} />
  </Surface>
);

export default defineEntry({
  id: 'secret-row',
  name: 'SecretRow, ExpiringCode',
  group: 'pass',
  text: 'A line of 72: hidden, shown by its eye, copied without showing, three buttons at most. A copied secret leaves the clipboard after 30 s. A code that changes bears a ring of 28; under 5 s ring and digits turn coral.\nOn a phone, the same.',
  states: [
    { id: 'hidden', name: 'Hidden', render: () => sheet(19) },
    { id: 'soon', name: 'About to change', render: () => sheet(3) },
  ],
});
