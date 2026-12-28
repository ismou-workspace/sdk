import { CodeAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'code-answer',
  name: 'CodeAnswer',
  group: 'rich',
  text: 'Its language at the top left, a button to copy, three inks only: the language’s words, the text, the remarks. 14 / 22.\nOn a phone, it slides; it never wraps.',
  states: [
    {
      id: 'python',
      name: 'Python',
      render: () => (
        <CodeAnswer
          language="python"
          code={
            'from pathlib import Path\n\n# one photo, one month\nfor f in Path("photos").glob("*.jpg"):\n    print(f.name)'
          }
        />
      ),
    },
  ],
});
