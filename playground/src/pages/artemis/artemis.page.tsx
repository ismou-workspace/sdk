import { Artemis, type ArtemisState } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const states: [ArtemisState, string][] = [
  ['waits', 'Waits'],
  ['listens', 'Listens'],
  ['thinks', 'Thinks'],
  ['shows', 'Shows'],
  ['asleep', 'Sleeps'],
];

export default defineEntry({
  id: 'artemis',
  name: 'Artemis',
  group: 'artemis',
  text: 'The only thing with volume, eyes and pink. Only her eyes move. 44 on the bar and beside an answer, 72 on her page, 40 in a row. Asleep: eyes closed.\nOn a phone, 60 on her page.',
  states: [
    {
      id: 'eyes',
      name: 'What her eyes say',
      render: () => (
        <ul className="flex flex-wrap gap-7">
          {states.map(([state, name]) => (
            <li key={state} className="grid justify-items-center gap-2 text-grey text-small">
              <Artemis state={state} size={72} follows={false} />
              {name}
            </li>
          ))}
        </ul>
      ),
    },
  ],
});
