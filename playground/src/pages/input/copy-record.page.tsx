import { CopyLine, CopyRecords, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'copy-record',
  name: 'CopyRecord, CopyLine',
  group: 'input',
  text: 'Values to carry to someone else: the purpose, the state, then each part with its own copy button (72, the rest, 44). Under a wrong value, what was found and what it causes.\nOn a phone, the same; a long value wraps.',
  states: [
    {
      id: 'records',
      name: 'To add',
      render: () => (
        <div className="mx-auto w-[min(520px,100%)]">
          <CopyRecords
            records={[
              {
                id: 'mx',
                title: 'Receive your mail',
                state: 'inPlace',
                parts: [
                  { label: 'Type', value: 'MX' },
                  { label: 'Name', value: '@' },
                  { label: 'Value', value: 'mail.house.example' },
                ],
              },
              {
                id: 'spf',
                title: 'Say who may write for you',
                state: 'improve',
                stateLabel: 'Not seen yet',
                parts: [{ label: 'Value', value: 'v=spf1 mx -all' }],
              },
            ]}
          />
        </div>
      ),
    },
    {
      id: 'found',
      name: 'What is there instead',
      render: () => (
        <div className="mx-auto w-[min(520px,100%)]">
          <CopyRecords
            summary={{
              found: 0,
              effect: 'Your mail may land in junk.',
              host: { name: 'Cloudflare', onOpen: () => undefined },
            }}
            records={[
              {
                id: 'spf',
                title: 'Say who may write for you',
                state: 'wrong',
                parts: [{ label: 'Value', value: 'v=spf1 mx -all' }],
                found: {
                  value: 'v=spf1 include:old.example -all',
                  effect: 'It allows only your former host.',
                },
              },
              {
                id: 'dmarc',
                title: 'Say what to do with fakes',
                state: 'improve',
                parts: [{ label: 'Value', value: 'v=DMARC1; p=quarantine' }],
                found: {
                  value: 'v=DMARC1; p=none',
                  effect: 'Fakes are reported, but still arrive.',
                },
              },
            ]}
          />
        </div>
      ),
    },
    {
      id: 'line',
      name: 'One line',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <CopyLine label="the key" value="ism_9QF4-2MNA-94TX-LB6R-0WEP-H3VD-8RJ5-C1YZ" />
        </Surface>
      ),
    },
  ],
});
