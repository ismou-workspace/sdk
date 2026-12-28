import { InlineReply } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

function Demo({ text = '' }: { text?: string }) {
  const [value, setValue] = React.useState(text);
  return (
    <InlineReply
      value={value}
      onValueChange={setValue}
      onSend={() => setValue('')}
      onExpand={nothing}
    />
  );
}

export default defineEntry({
  id: 'inline-reply',
  name: 'InlineReply',
  group: 'views',
  text: 'Under what is read, a line to answer: 44 at rest, it grows once written in and shows its buttons. Ctrl Enter sends.\nOn a phone, a “Reply” button opens the writing page.',
  states: [
    { id: 'rest', name: 'At rest', render: () => <Demo /> },
    {
      id: 'writing',
      name: 'Writing',
      render: () => <Demo text="We’ll come on Wednesday, with Lou." />,
    },
  ],
});
