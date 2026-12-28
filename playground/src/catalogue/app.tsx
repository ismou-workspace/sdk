import { ComponentPage } from './component-page.tsx';
import { Home } from './home.tsx';
import { ENTRIES } from './registry.ts';
import { Screen } from './screen.tsx';
import { TEMPLATES } from './templates.tsx';
import { TokensPage } from './tokens-page.tsx';

/** `/`, `/tokens`, `/templates/<name>`, `/<component>` and `/<component>/<state>`. */
export function App({ path }: { path: string }) {
  const [id, stateId] = path.split('/').filter(Boolean);
  if (!id) return <Home entries={ENTRIES} />;
  if (id === 'tokens') return <TokensPage />;
  const template = TEMPLATES.find((one) => id === 'templates' && one.id === stateId);
  if (template) return template.render();
  const entry = ENTRIES.find((one) => one.id === id);
  const state = entry?.states.find((one) => one.id === stateId);
  if (entry && state) return <Screen entry={entry} state={state} />;
  if (entry && !stateId) return <ComponentPage entry={entry} />;
  return (
    <main data-screen data-page className="p-7">
      <h1 className="text-title">No such page</h1>
      <p className="mt-4">
        <a href="/">Catalogue</a>
      </p>
    </main>
  );
}
