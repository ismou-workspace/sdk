import { Attachment, AttachmentChips, List, Row, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

export default defineEntry({
  id: 'attachment',
  name: 'Attachment, AttachmentChips',
  group: 'show',
  text: 'Before sending: 72 high, radius 20, 240 wide at most, a cross of 32 at 4 from the edge. In a list: two chips of 32 and the count of the others, under the words.\nOn a phone, a row that slides.',
  states: [
    {
      id: 'before',
      name: 'Before sending',
      render: () => (
        <Surface padding="rows" className="mx-auto w-fit max-w-full">
          <div className="flex gap-2 overflow-x-auto">
            <Attachment
              name="Morning dune"
              kind="image"
              preview={SAMPLES.dune}
              onRemove={() => undefined}
            />
            <Attachment name="Budget" kind="spreadsheet" onRemove={() => undefined} />
            <Attachment name="Sending" kind="pdf" busy onRemove={() => undefined} />
          </div>
        </Surface>
      ),
    },
    {
      id: 'chips',
      name: 'In a list',
      render: () => (
        <Surface padding="rows" className="mx-auto w-[min(480px,100%)]">
          <List>
            <Row
              media={{ person: { name: 'School' } }}
              title="Lou’s school"
              detail="Beach outing"
            />
            <li className="pr-5 pl-16">
              <AttachmentChips
                attachments={[
                  { id: '1', name: 'Permission.pdf', kind: 'pdf' },
                  { id: '2', name: 'To bring', kind: 'markdown' },
                  { id: '3', name: 'Map', kind: 'image' },
                  { id: '4', name: 'Menu', kind: 'document' },
                ]}
                onOpen={() => undefined}
                onDownloadAll={() => undefined}
              />
            </li>
          </List>
        </Surface>
      ),
    },
  ],
});
