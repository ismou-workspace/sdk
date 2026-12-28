import { type ImportedFile, ImportTracker } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const quote: ImportedFile = {
  id: 'a',
  name: 'Kitchen quote',
  kind: 'pdf',
  progress: 74,
  detail: '74 % of 1.2 MB, to My Drive',
};
const film: ImportedFile = {
  id: 'b',
  name: 'Video of the show',
  kind: 'video',
  progress: 10,
  error: 'Over 50 MB: too big for a single file.',
};
const done: ImportedFile = { ...quote, progress: 100, detail: '1.2 MB, in My Drive' };

export default defineEntry({
  id: 'import-tracker',
  name: 'ImportTracker',
  group: 'feedback',
  text: 'A pill of 44 above the bar while files are imported: running, all there, one failed. Pressed, a line per file with its reason.\nOn a phone, the same.',
  states: [
    { id: 'running', name: 'Running', render: () => <ImportTracker files={[done, quote]} /> },
    { id: 'done', name: 'All there', render: () => <ImportTracker files={[done]} /> },
    {
      id: 'failed',
      name: 'One failed, open',
      render: () => <ImportTracker files={[done, film]} defaultOpen />,
    },
    {
      id: 'open',
      name: 'Running, open',
      render: () => <ImportTracker files={[quote, film]} defaultOpen />,
    },
  ],
});
