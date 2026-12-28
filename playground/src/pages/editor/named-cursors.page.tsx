import { cursorTint, NamedCursors } from '@ismou-workspace/ui/editor';
import { defineEntry } from '../../catalogue/entry.ts';

const people = [{ name: 'Camille' }, { name: 'Tom' }];

export default defineEntry({
  id: 'named-cursors',
  name: 'NamedCursors',
  group: 'editor',
  text: 'Each person has a line of 2 and a name (12, the one text under 14: it repeats the face) in one of six tints. The name stays while they write, then fades. The faces are on top, in the same order.\nThe same on a phone.',
  states: [
    {
      id: 'writing',
      name: 'Two people writing',
      render: () => (
        <div className="max-w-[65ch] pt-4">
          <NamedCursors people={people} />
          <p className="pt-7 text-reading leading-[40px]">
            Tent, pegs, saucepan
            <NamedCursors.Caret name="Camille" tint={cursorTint(0)} writing />.
            <br />
            The 9:12 train, with the dog
            <NamedCursors.Caret name="Tom" tint={cursorTint(1)} writing />
          </p>
        </div>
      ),
    },
    {
      id: 'quiet',
      name: 'They stopped',
      render: () => (
        <p className="text-reading">
          Tent, pegs, saucepan
          <NamedCursors.Caret name="Camille" tint={cursorTint(0)} />.
        </p>
      ),
    },
  ],
});
