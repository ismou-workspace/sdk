import { Upload } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'upload',
  name: 'Upload',
  group: 'feedback',
  text: 'What is arriving, above the bar where the message will be: ring 32, name; several: one ring and their number.\nOn a phone, the same place.',
  states: [
    {
      id: 'several',
      name: 'Several',
      render: () => (
        <div className="flex justify-center">
          <Upload files={3} value={62} />
        </div>
      ),
    },
    {
      id: 'one',
      name: 'One',
      render: () => (
        <div className="flex justify-center">
          <Upload files="Kitchen quote with a very long name that is cut.pdf" value={30} />
        </div>
      ),
    },
  ],
});
