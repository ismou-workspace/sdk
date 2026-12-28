import type { Tint } from '@ismou-workspace/contracts';

/** The catalogue's groups, the folders of `ui/src`, in order, each with its light. */
export const GROUPS = [
  { id: 'frame', name: 'Frame', tint: 'blue' },
  { id: 'act', name: 'Acting', tint: 'coral' },
  { id: 'input', name: 'Input', tint: 'mint' },
  { id: 'show', name: 'Showing', tint: 'butter' },
  { id: 'views', name: 'Views', tint: 'peach' },
  { id: 'pass', name: 'Pass', tint: 'lilac' },
  { id: 'feedback', name: 'Feedback', tint: 'coral' },
  { id: 'front', name: 'Front', tint: 'blue' },
  { id: 'showcase', name: 'Showcase', tint: 'butter' },
  { id: 'entity', name: 'Entity', tint: 'mint' },
  { id: 'editor', name: 'Editor', tint: 'peach' },
  { id: 'artemis', name: 'Artemis', tint: 'pink' },
  { id: 'rich', name: 'Rich', tint: 'lilac' },
] as const satisfies readonly { id: string; name: string; tint: Tint | 'pink' }[];

export type GroupId = (typeof GROUPS)[number]['id'];
