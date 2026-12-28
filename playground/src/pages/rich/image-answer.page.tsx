import { ImageAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const images = Object.entries(SAMPLES).map(([name, src]) => ({
  id: name,
  src,
  alt: name,
  site: 'pornic.example',
}));

export default defineEntry({
  id: 'image-answer',
  name: 'ImageAnswer',
  group: 'rich',
  text: 'Four at most in one frame (4 apart, radius 28), the last counts the others. A press opens them large, with the page they come from.',
  states: [{ id: 'six', name: 'Six pictures', render: () => <ImageAnswer images={images} /> }],
});
