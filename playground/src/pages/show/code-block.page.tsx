import { CodeBlock } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'code-block',
  name: 'CodeBlock',
  group: 'show',
  text: 'Settings and technical answers, the only other font of the system, 14/22, radius 28. Always the same copy button, 32 at 12 from the corner.\nOn a phone, it slides, it does not wrap.',
  states: [
    {
      id: 'code',
      name: 'Code',
      render: () => (
        <CodeBlock
          className="mx-auto w-[min(440px,100%)]"
          code={'services:\n  ismou:\n    image: ismou\n    volumes: ["./ismou:/data"]'}
        />
      ),
    },
  ],
});
