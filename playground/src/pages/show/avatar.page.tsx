import { Avatar, AvatarStack, GeneratedFace, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const people = ['Odile', 'Camille', 'Tom', 'Lou', 'Sacha'].map((name) => ({ name }));

export default defineEntry({
  id: 'avatar',
  name: 'Avatar, AvatarStack, GeneratedFace',
  group: 'show',
  text: 'A person’s round photo, or the face drawn from their name: never letters. 44 heads a row, 36 the top bar, 28 a folder, overlapping by 8. A face is pills, two tints and no eyes.\nOn a phone, the same.',
  states: [
    {
      id: 'sizes',
      name: 'Sizes and stacks',
      render: () => (
        <Surface className="mx-auto grid w-fit max-w-full justify-items-start gap-5">
          <div className="flex items-center gap-4">
            <Avatar name="Odile" photo={SAMPLES.meadow} />
            <Avatar name="Camille" />
            <Avatar name="Tom" size={36} />
            <Avatar name="Lou" size={28} />
            <Avatar name="Pool" thing="blue" />
          </div>
          <AvatarStack people={people} />
          <div className="flex flex-wrap gap-4">
            {people.map((person) => (
              <GeneratedFace key={person.name} seed={person.name} size={56} />
            ))}
          </div>
        </Surface>
      ),
    },
  ],
});
