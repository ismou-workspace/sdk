import { CodeField } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo({ start = '', error }: { start?: string; error?: string }) {
  const [value, setValue] = useState(start);
  return (
    <div className="mx-auto w-fit max-w-full">
      <CodeField label="Six-digit code" value={value} onChange={setValue} error={error} />
    </div>
  );
}

export default defineEntry({
  id: 'code-field',
  name: 'CodeField',
  group: 'input',
  text: 'One pill per digit, 44 × 56, 8 apart. A paste fills them all and the last digit submits: there is no button.\nOn a phone, the number pad opens and the code received is offered.',
  states: [
    { id: 'empty', name: 'Empty', render: () => <Demo /> },
    {
      id: 'wrong',
      name: 'Wrong',
      render: () => <Demo start="12" error="That code is not the right one." />,
    },
  ],
});
