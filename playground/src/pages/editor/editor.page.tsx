import { Editor } from '@ismou-workspace/ui/editor';
import {
  CodeIcon,
  LinkSimpleIcon,
  ListChecksIcon,
  TextBIcon,
  TextItalicIcon,
} from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const formats = [
  {
    id: 'bold',
    label: 'Bold',
    icon: TextBIcon,
    shortcut: 'Ctrl B',
    pressed: false,
    onSelect: nothing,
  },
  { id: 'italic', label: 'Italic', icon: TextItalicIcon, onSelect: nothing },
  { id: 'code', label: 'Code', icon: CodeIcon, onSelect: nothing },
  { id: 'check', label: 'Checklist', icon: ListChecksIcon, onSelect: nothing },
  { id: 'link', label: 'Link', icon: LinkSimpleIcon, onSelect: nothing },
];

const text = (
  <>
    <p>
      Measure <mark>the fridge alcove</mark>, again. Ask Tom for the jigsaw. Paint: the white, not
      the other white.
    </p>
    <h2>Saturday</h2>
    <ul>
      <li>Two shelves of oak</li>
      <li>A box of screws</li>
    </ul>
  </>
);

export default defineEntry({
  id: 'editor',
  name: 'Editor',
  group: 'editor',
  text: 'A white page without toolbar: the shaping shows above what is selected, and leaves with it. Body 18/28, 65 characters a line; the bubble is 44, 8 from the selection.\nOn a phone, the bubble sits on the keyboard, a plus above it.',
  states: [
    {
      id: 'selected',
      name: 'Words selected',
      render: () => (
        <Editor
          className="pt-14"
          selection={{ top: 56, bottom: 84, left: 72 }}
          formats={formats}
          highlight={{ onPick: nothing }}
          onInsert={nothing}
        >
          {text}
        </Editor>
      ),
    },
    { id: 'reading', name: 'Nothing selected', render: () => <Editor>{text}</Editor> },
  ],
});
