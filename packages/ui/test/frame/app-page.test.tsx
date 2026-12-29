import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AppPage } from '../../src/frame/app-page.tsx';

afterEach(cleanup);

describe('AppPage', () => {
  it('arrives when an app is entered, and not when its places are switched after', () => {
    const entered = render(<AppPage>Inbox</AppPage>);
    const page = entered.container.querySelector('main[data-page]') as HTMLElement;
    expect(page.classList.contains('animate-arrive')).toBe(true);
    entered.unmount();

    const switched = render(<AppPage>Sent</AppPage>);
    const again = switched.container.querySelector('main[data-page]') as HTMLElement;
    expect(again.classList.contains('animate-arrive')).toBe(false);
  });

  it('holds what floats over the page outside the scrolling main, taking no pointer', () => {
    const { container, getByRole } = render(
      <AppPage float={<button type="button">Artemis</button>}>Thread</AppPage>,
    );
    const page = container.querySelector('main[data-page]') as HTMLElement;
    const float = getByRole('button', { name: 'Artemis' });
    expect(page.contains(float)).toBe(false);
    expect(float.parentElement?.classList.contains('pointer-events-none')).toBe(true);
    expect(float.parentElement?.classList.contains('absolute')).toBe(true);
  });

  it('draws no float layer when there is none', () => {
    const { container } = render(<AppPage>Thread</AppPage>);
    expect(container.querySelector('.pointer-events-none.absolute')).toBeNull();
  });
});
