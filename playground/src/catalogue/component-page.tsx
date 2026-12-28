import type { Entry } from './entry.ts';
import { GROUPS } from './groups.ts';

/** A component: its rule and measures, then each state, wide and on a phone. */
export function ComponentPage({ entry }: { entry: Entry }) {
  const group = GROUPS.find((one) => one.id === entry.group);
  return (
    <main data-page data-tint={group?.tint} className="light-page h-dvh overflow-y-auto">
      <div className="mx-auto max-w-[1100px] px-7 py-14 phone:px-4 phone:py-7">
        <p>
          <a href="/">Catalogue</a> · {group?.name}
        </p>
        <h1 className="mt-4 text-display phone:text-display-phone">{entry.name}</h1>
        <p className="mt-4 max-w-[68ch] whitespace-pre-line">{entry.text}</p>
        {entry.states.map((state) => (
          <section key={state.id} data-screen className="mt-14 border-line border-t pt-4">
            <h2 className="mb-4 text-subtitle">
              <a href={`/${entry.id}/${state.id}`}>{state.name}</a>
            </h2>
            {state.overlay ? (
              <iframe
                title={state.name}
                src={`/${entry.id}/${state.id}`}
                loading="lazy"
                className="block h-[520px] w-full rounded-box shadow-rest"
              />
            ) : (
              state.render()
            )}
            {entry.phone !== false && (
              <iframe
                title={`${state.name} on a phone`}
                src={`/${entry.id}/${state.id}`}
                loading="lazy"
                className="mt-7 block h-[740px] w-[360px] max-w-full rounded-phone border border-line"
              />
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
