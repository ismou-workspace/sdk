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
});
