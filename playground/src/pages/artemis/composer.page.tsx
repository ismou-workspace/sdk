import { Composer, Launcher, Uploads } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { APPS, DRIVE } from '../../samples-frame.ts';
import { nothing } from '../../samples-views.tsx';

function Demo({ text = '', working = false, joined = false }) {
  const [value, setValue] = React.useState(text);
  return (
    <Composer
      value={value}
      onValueChange={setValue}
      onSend={() => setValue('')}
      {...(working && { onStop: nothing })}
      onAttach={nothing}
      onDictate={nothing}
      app={<Launcher current={DRIVE} apps={APPS} />}
      placeholder="Write to Artemis"
      attached={joined}
      attachments={
        joined && (
          <Uploads
            uploads={[
              { id: 'photo', name: 'The dog', preview: SAMPLES.dusk },
              { id: 'budget', name: 'Budget', media: { kind: 'spreadsheet' } },
            ]}
            onRemove={nothing}
          />
        )
      }
    />
  );
}

export default defineEntry({
  id: 'composer',
  name: 'Composer',
  group: 'artemis',
  text: 'At her place the bar becomes a composer: here one writes and Enter sends, Shift Enter breaks. 56 at rest, 188 of text at most. Past one line the text takes the width and the buttons go under. Stop while she works.\nOn a phone, Enter breaks, the arrow sends.',
  states: [
    { id: 'rest', name: 'At rest', render: () => <Demo /> },
    {
      id: 'long',
      name: 'Several lines',
      render: () => (
        <Demo text="Can you find the quote for the roof, the one from last spring, and tell me what it came to with the insulation, and whether they ever sent a new one?" />
      ),
    },
    { id: 'joined', name: 'Something joined', render: () => <Demo joined /> },
    { id: 'working', name: 'While she works', render: () => <Demo working /> },
  ],
});
