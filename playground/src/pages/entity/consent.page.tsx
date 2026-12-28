import { Consent } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { FAMILIES } from '../../samples-entity.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'consent',
  name: 'Consent',
  group: 'entity',
  text: 'An installed app asks what it wants to do, by family, in verbs, without code names. What is new comes first with a badge; refusing is as big as accepting. Icon 96, buttons 56, 520 wide.\nOn a phone, the whole screen, the buttons at the bottom.',
  states: [
    {
      id: 'asking',
      name: 'An app asks',
      render: () => (
        <Consent
          app={{ name: 'Garden', icon: SAMPLES.meadow, origin: 'garden.maison.example' }}
          families={FAMILIES}
          onAccept={nothing}
          onDeny={nothing}
        />
      ),
    },
  ],
});
