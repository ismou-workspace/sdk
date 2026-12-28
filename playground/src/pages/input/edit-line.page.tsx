import { EditLine } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const nothing = () => {};
const kinds = [
  { value: 'mobile', label: 'Mobile' },
  { value: 'home', label: 'Home' },
  { value: 'custom', label: 'Custom…' },
];

export default defineEntry({
  id: 'edit-line',
  name: 'EditLine',
  group: 'input',
  text: 'A line corrected where it is read: its kind in a pill, its field, a tick and a bin.\nEnter or leaving keeps, Escape leaves it.',
  states: [
    {
      id: 'typed',
      name: 'With its kind',
      render: () => (
        <EditLine
          label="Phone"
          value="06 00 00 00 51"
          kinds={kinds}
          kind="mobile"
          onKeep={nothing}
          onClose={nothing}
          onRemove={nothing}
        />
      ),
    },
    {
      id: 'lines',
      name: 'Several lines',
      render: () => (
        <EditLine
          label="Notes"
          value="Call before 20:00."
          lines
          onKeep={nothing}
          onClose={nothing}
        />
      ),
    },
  ],
});
