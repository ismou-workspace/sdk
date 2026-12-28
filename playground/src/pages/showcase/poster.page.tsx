import { Poster } from '@ismou-workspace/ui/showcase';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const posters = [
  { src: SAMPLES.meadow, alt: 'A meadow', sentence: 'He came home.' },
  { src: SAMPLES.poppies, alt: 'Poppies', sentence: 'It was May.' },
  { src: SAMPLES.dusk, alt: 'Hills at dusk', sentence: 'He’s asleep.' },
];

export default defineEntry({
  id: 'poster',
  name: 'Poster',
  group: 'showcase',
  text: 'A photo, a sentence, the word: the sentence top left, 14 % of the width, the word below at 9.5 %, a margin of 1/14. No address, no button, no slogan. The strong version has no photo: Artemis, giant.\nOn a phone, three small side by side.',
  states: [
    {
      id: 'posters',
      name: 'Three posters',
      render: () => (
        <div className="grid grid-cols-3 items-start gap-2">
          {posters.map(({ sentence, ...photo }) => (
            <Poster key={sentence} photo={photo} sentence={sentence} />
          ))}
        </div>
      ),
    },
    {
      id: 'strong',
      name: 'Wide, and the strong one',
      render: () => (
        <div className="grid gap-2">
          <Poster
            wide
            photo={{ src: SAMPLES.sea, alt: 'A cove' }}
            sentence="Everything is at home."
          />
          <Poster wide />
        </div>
      ),
    },
  ],
});
