import { Piece } from '@ismou-workspace/ui';
import { FileTextIcon, KeyIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'piece',
  name: 'Piece',
  group: 'show',
  text: 'A grey card in a column of its own, what it holds at the start: an attachment, a key, a line of a file. Its own button, if it has one, fills it. 56 at least, radius 20.\nOn a phone, 8 less at the right.',
  states: [
    {
      id: 'pieces',
      name: 'Attachments and a key',
      render: () => (
        <div className="mx-auto grid w-[min(440px,100%)] gap-2">
          <Piece>
            <FileTextIcon aria-hidden className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Quote for the roof.pdf</span>
          </Piece>
          <Piece>
            <KeyIcon aria-hidden className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Recovery key, 4 of 8</span>
          </Piece>
        </div>
      ),
    },
  ],
});
