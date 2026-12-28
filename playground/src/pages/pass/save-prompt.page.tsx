import { SavePrompt } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const vaults = [
  { value: 'own', label: 'Personal' },
  { value: 'house', label: 'House' },
];

function Demo() {
  const [vault, setVault] = useState('own');
  return (
    <SavePrompt
      className="mx-auto"
      name="Town pool"
      account="sacha@house.example"
      media={{ person: { name: 'Pool' } }}
      vaults={vaults}
      vault={vault}
      onVaultChange={setVault}
      onSave={() => undefined}
      onLater={() => undefined}
      onNever={() => undefined}
    />
  );
}

export default defineEntry({
  id: 'save-prompt',
  name: 'SavePrompt',
  group: 'pass',
  text: 'A small box at the top right of the page, 340 wide: the name, the account, where to keep it. Three answers: keep, not now, never here. It blocks nothing and leaves by itself.\nOn a phone, a sheet at the bottom.',
  states: [{ id: 'asked', name: 'Asked', render: () => <Demo /> }],
});
