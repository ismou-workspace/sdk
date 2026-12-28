import { Bubble } from '@ismou-workspace/ui';
import { RichText, SourceChip } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

const text = `### Start with the roof

A good part of the heat leaves there [source](https://maison-sobre.example). Wood wool also keeps the cool in summer [source](https://bricole.example).

1. Check that the frame is dry.
2. Lay **10 cm** between the rafters.`;

const sources = [
  { url: 'https://maison-sobre.example', name: 'maison-sobre' },
  { url: 'https://bricole.example', name: 'bricole' },
];

export default defineEntry({
  id: 'rich-text',
  name: 'RichText, SourceChip',
  group: 'rich',
  text: 'A long answer keeps its bubble, with headings, lists and bold. A source is a small pill (24) right after what it proves, never a list at the end. 520 wide at most, 460 for a block.\nOn a phone, the whole width.',
  states: [
    {
      id: 'answer',
      name: 'A long answer',
      render: () => (
        <div className="flex flex-col">
          <Bubble from="her" rich>
            <RichText sources={sources}>{text}</RichText>
          </Bubble>
        </div>
      ),
    },
    {
      id: 'code',
      name: 'With code and a table',
      render: () => (
        <div className="flex flex-col">
          <Bubble from="her" rich>
            <RichText>
              {
                'Run `npm test`:\n\n```sh\nnpm test\n```\n\n| Wool | 10 cm |\n|---|---|\n| Wood | 14 € |'
              }
            </RichText>
          </Bubble>
        </div>
      ),
    },
    {
      id: 'chip',
      name: 'A source alone',
      render: () => <SourceChip name="pornic-outings" href="https://pornic-outings.example" />,
    },
  ],
});
