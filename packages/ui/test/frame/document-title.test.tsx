import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DocumentTitle, documentTitle, usePageTitle } from '../../src/frame/document-title.tsx';

afterEach(cleanup);

function Named({ page }: { page: string }) {
  usePageTitle(page);
  return null;
}

describe('documentTitle', () => {
  it('names the page, then the app; just the app on its own page', () => {
    expect(documentTitle('Drive', 'Projects')).toBe('Projects | Drive · Ismou');
    expect(documentTitle('Contacts', 'Contacts')).toBe('Contacts · Ismou');
    expect(documentTitle('Drive')).toBe('Drive · Ismou');
  });
});

describe('DocumentTitle', () => {
  it('titles the tab after the page that names itself, and gives the old title back', () => {
    document.title = 'Before';
    const { rerender, unmount } = render(
      <DocumentTitle appName="Drive">
        <Named page="Projects" />
      </DocumentTitle>,
    );
    expect(document.title).toBe('Projects | Drive · Ismou');

    rerender(
      <DocumentTitle appName="Drive">
        <p>No name</p>
      </DocumentTitle>,
    );
    expect(document.title).toBe('Drive · Ismou');

    unmount();
    expect(document.title).toBe('Before');
  });
});
