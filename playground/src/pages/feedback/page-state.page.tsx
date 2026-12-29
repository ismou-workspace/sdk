import { PageState, type PageStateKind } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const state = (kind: PageStateKind, name: string) => ({
  id: kind.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
  name,
  render: () => <PageState state={kind} action={{ onAct: () => {} }} />,
});

const twoVerbs = {
  id: 'broken-two-verbs',
  name: 'Broken, with Go back',
  render: () => (
    <PageState state="broken" action={{ onAct: () => {} }} secondary={{ onAct: () => {} }} />
  ),
};

export default defineEntry({
  id: 'page-state',
  name: 'PageState',
  group: 'feedback',
  text: 'Loading, nothing found, page not found, gone, forbidden, broken, session over: a sentence, what to do, one ink verb (a broken page has a second, white one). The head and the bar stay.\nOn a phone, the same.',
  states: [
    state('loading', 'Arriving'),
    state('notFound', 'Nothing found'),
    state('pageNotFound', 'Page not found'),
    state('gone', 'Gone'),
    state('forbidden', 'Forbidden'),
    state('broken', 'Broken'),
    twoVerbs,
    state('sessionOver', 'Session over'),
  ],
});
