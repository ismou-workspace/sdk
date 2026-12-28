import { More, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const fold = (open: boolean) => (
  <Surface className="mx-auto w-[min(440px,100%)]">
    <More label="Copy, send later" open={open}>
      <p>Copy to</p>
      <p>Send: right away</p>
    </More>
  </Surface>
);

export default defineEntry({
  id: 'more',
  name: 'More',
  group: 'act',
  text: 'A form shows what everyone fills; the rest holds on one line that names it, never “Advanced”. 44 high, one level only.\nOn a phone, the same, above the keyboard.',
  states: [
    { id: 'folded', name: 'Folded', render: () => fold(false) },
    { id: 'open', name: 'Open', render: () => fold(true) },
  ],
});
