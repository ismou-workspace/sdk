import { useState } from 'react';
import type { Entry } from './entry.ts';
import { GROUPS } from './groups.ts';
import { TEMPLATES } from './templates.tsx';

/** The catalogue: a search, then the groups, each in its light. */
export function Home({ entries }: { entries: readonly Entry[] }) {
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();
  const found = entries.filter((entry) => entry.name.toLowerCase().includes(wanted));
  return (
    <main data-screen data-page className="h-dvh overflow-y-auto">
      <div className="mx-auto max-w-[1100px] px-7 py-14 phone:px-4 phone:py-7">
        <h1 className="text-display phone:text-display-phone">Ismou’s design system</h1>
        <p className="mt-4 mb-7 text-reading text-ink-soft">
          Every component, in every state. The <a href="/tokens">tokens</a>.
        </p>
        <nav aria-label="Page templates" className="mb-7 flex flex-wrap gap-x-4">
          {TEMPLATES.map((template) => (
            <a
              key={template.id}
              href={`/templates/${template.id}`}
              className="px-2 py-2.5 underline"
            >
              {template.name}
            </a>
          ))}
        </nav>
        <input
          type="search"
          data-boundary
          aria-label="Find a component"
          placeholder="Find a component"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 w-full rounded-full border border-edge px-4"
        />
        <div className="mt-7 grid grid-cols-3 items-start gap-4 narrow:grid-cols-2 phone:grid-cols-1">
          {GROUPS.map((group) => {
            const inside = found.filter((entry) => entry.group === group.id);
            if (wanted && inside.length === 0) return null;
            return (
              <section
                key={group.id}
                data-tint={group.tint}
                className="light-scene rounded-box p-4"
              >
                <h2 className="px-3 text-subtitle">{group.name}</h2>
                {inside.length === 0 && <p className="px-3 pt-2 text-ink-soft">Nothing yet.</p>}
                <ul className="mt-2">
                  {inside.map((entry) => (
                    <li key={entry.id}>
                      <a
                        href={`/${entry.id}`}
                        className="flex h-11 items-center rounded-full px-3 hoverable:bg-veil"
                      >
                        {entry.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
