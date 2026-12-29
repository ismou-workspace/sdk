import { FailureBanner } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'failure-banner',
  name: 'FailureBanner',
  group: 'feedback',
  text: 'A load that failed, where it was: a coral banner, inline, with one thing to do, "Try again". The title says what did not load, in the app’s words.\nOn a phone, the same, full width.',
  states: [
    {
      id: 'inline',
      name: 'Where the list was',
      render: () => <FailureBanner title="Contacts didn’t load" onRetry={() => {}} />,
    },
    {
      id: 'detail',
      name: 'With what is known',
      render: () => (
        <FailureBanner title="Mail didn’t load" onRetry={() => {}}>
          The server didn’t answer. Your drafts are safe.
        </FailureBanner>
      ),
    },
  ],
});
