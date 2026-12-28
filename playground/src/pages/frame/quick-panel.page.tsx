import { Artemis, QuickPanel } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const nothing = () => {};
const seen = [
  { id: 'cat', label: 'The cat' },
  { id: 'eggs', label: 'Granny’s eggs' },
];
const questions = ['Sum them up', 'What matters?'];
const frame = 'mx-auto w-[min(680px,100%)]';

export default defineEntry({
  id: 'quick-panel',
  name: 'QuickPanel',
  group: 'frame',
  text: 'Speaking to her about things one selected: Ctrl J, or a touch on Artemis. Pills say what she sees; 2 or 3 ready questions; she answers there, can be stopped, or goes on at her page.\nOn a phone, the same above the keyboard.',
  states: [
    {
      id: 'questions',
      name: 'Its questions',
      render: () => (
        <QuickPanel className={frame} seen={seen} questions={questions} onAsk={nothing} />
      ),
    },
    {
      id: 'working',
      name: 'Looking',
      render: () => (
        <QuickPanel
          className={frame}
          seen={seen}
          questions={questions}
          onAsk={nothing}
          working
          onStop={nothing}
        />
      ),
    },
    {
      id: 'answer',
      name: 'Answered',
      render: () => (
        <QuickPanel
          className={frame}
          seen={seen}
          questions={questions}
          onAsk={nothing}
          answer={<p>The cat came back, and Granny keeps you a dozen eggs.</p>}
          onContinue={nothing}
        />
      ),
    },
    { id: 'eyes', name: 'Her, alone', render: () => <Artemis size={72} label="Artemis" /> },
  ],
});
