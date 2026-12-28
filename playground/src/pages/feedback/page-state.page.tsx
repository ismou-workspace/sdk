import { PageState, type PageStateKind } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const state = (kind: PageStateKind, name: string) => ({
  id: kind.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
  name,
  render: () => <PageState state={kind} action={{ onAct: () => {} }} />,
});

export default defineEntry({
  id: 'page-state',
  name: 'PageState',
  group: 'feedback',
  text: 'Loading, nothing found, gone, forbidden, broken, session over: a sentence, what to do, one ink verb. The head and the bar stay.\nOn a phone, the same.',
  states: [
    state('loading', 'Arriving'),
    state('notFound', 'Nothing found'),
    state('gone', 'Gone'),
    state('forbidden', 'Forbidden'),
    state('broken', 'Broken'),
    state('sessionOver', 'Session over'),
  ],
});
