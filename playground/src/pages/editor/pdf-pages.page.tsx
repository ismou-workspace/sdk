import { PdfPages } from '@ismou-workspace/ui/pdf';
import { defineEntry } from '../../catalogue/entry.ts';
import { LEASE } from '../../samples-pdf.ts';

const BROKEN = new TextEncoder().encode('not a pdf');

export default defineEntry({
  id: 'pdf-pages',
  name: 'PdfPages',
  group: 'editor',
  text: 'The pages of a PDF, white sheets one under the other, 680 wide at most, drawn as they come near. Loaded by whoever shows a PDF.\nThe same on a phone.',
  states: [
    { id: 'pages', name: 'Two pages', render: () => <PdfPages source={LEASE} /> },
    { id: 'broken', name: 'Cannot be shown', render: () => <PdfPages source={BROKEN} /> },
  ],
});
