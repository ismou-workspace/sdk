import { type Block, BlockHandle, Editor, SlashMenu } from '@ismou-workspace/ui/editor';
import {
  ImageIcon,
  ListBulletsIcon,
  ListChecksIcon,
  QuotesIcon,
  TableIcon,
  TextHOneIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const blocks: Block[] = [
  { id: 'title', label: 'Title', icon: TextHOneIcon, family: 'text', typed: '#' },
  { id: 'quote', label: 'Quote', icon: QuotesIcon, family: 'text', typed: '>' },
  { id: 'check', label: 'To tick off', icon: ListChecksIcon, family: 'lists', typed: '[]' },
  { id: 'list', label: 'List', icon: ListBulletsIcon, family: 'lists', typed: '-' },
  { id: 'table', label: 'Table', icon: TableIcon, family: 'insert' },
  { id: 'image', label: 'Image', icon: ImageIcon, family: 'insert' },
];

const page = (
  <>
    <p>Paint: the white, not the other white.</p>
    <p>/</p>
  </>
);

export default defineEntry({
  id: 'block-handle',
  name: 'BlockHandle, SlashMenu',
  group: 'editor',
  text: 'At the side of the block under the pointer, a handle of 32: pulled, it moves it; pressed, it transforms it. Typing / opens the same blocks under the caret, in three families: text, lists, insert, with what could have been typed instead.\nOn a phone, no handle: the plus opens the same list.',
  states: [
    {
      id: 'handle',
      name: 'The handle and the list',
      render: () => (
        <div className="flex flex-wrap items-start gap-5">
          <div className="min-w-0 flex-1 basis-70 pl-10 phone:pl-0">
            <Editor
              onInsert={nothing}
              overlay={
                <BlockHandle
                  top={-2}
                  items={[{ id: 'trash', label: 'Trash', icon: TrashIcon, danger: true }]}
                />
              }
            >
              {page}
            </Editor>
          </div>
          <SlashMenu blocks={blocks} active={0} onPick={nothing} />
        </div>
      ),
    },
    {
      id: 'none',
      name: 'No matching block',
      render: () => <SlashMenu blocks={[]} active={0} onPick={nothing} />,
    },
  ],
});
