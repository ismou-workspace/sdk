// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMessagesHook, LocaleProvider, useLocale } from '../src/react.tsx';

afterEach(cleanup);

const useMessages = createMessagesHook({
  en: { drive: { title: 'My Drive', only: 'Only in English' } },
  fr: { drive: { title: 'Mon Drive' } },
});

function Title() {
  const t = useMessages();
  return (
    <p>
      {t.drive.title} · {t.drive.only} · {t.common.cancel} · {useLocale()}
    </p>
  );
}

describe('createMessagesHook', () => {
  it('speaks the provided language, the shared texts merged in, English as the fallback', () => {
    render(
      <LocaleProvider locale="fr">
        <Title />
      </LocaleProvider>,
    );

    expect(screen.getByText('Mon Drive · Only in English · Annuler · fr')).toBeDefined();
    expect(document.documentElement.lang).toBe('fr');
  });

  it('speaks English outside a provider', () => {
    render(<Title />);

    expect(screen.getByText('My Drive · Only in English · Cancel · en')).toBeDefined();
  });
});
