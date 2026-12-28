import { Results } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { RESULTS } from '../../samples-frame.ts';

const nothing = () => {};
const frame = 'mx-auto w-[min(680px,100%)]';

export default defineEntry({
  id: 'results',
  name: 'Results, useResultsKeys',
  group: 'frame',
  text: 'What the apps found, at once and without Artemis; 5 at most an app. Asking her is the last row, always there. Enter opens, Ctrl Enter asks her.\nOn a phone, the list stops above the keyboard.',
  states: [
    {
      id: 'found',
      name: 'Found',
      render: () => (
        <Results
          className={frame}
          query="ch"
          groups={[{ id: 'all', results: RESULTS.flatMap((group) => group.results) }]}
          selected={0}
          onOpen={nothing}
          onAsk={nothing}
        />
      ),
    },
    {
      id: 'groups',
      name: 'By app, asking chosen',
      render: () => (
        <Results
          className={frame}
          query="ch"
          groups={RESULTS}
          selected={3}
          onOpen={nothing}
          onAsk={nothing}
        />
      ),
    },
    {
      id: 'asleep',
      name: 'Nothing, and she sleeps',
      render: () => (
        <Results className={frame} query="zz" groups={[]} selected={0} onOpen={nothing} />
      ),
    },
  ],
});
