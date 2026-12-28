import * as React from 'react';

/** The platform's name, last in every tab's title. */
const PLATFORM_NAME = 'Ismou';

/** `Projects | Drive · Ismou`: the page, then the app; just the app on a page named after it. */
export function documentTitle(appName: string, page?: string): string {
  const app = `${appName} · ${PLATFORM_NAME}`;
  return page && page !== appName ? `${page} | ${app}` : app;
}

const PageTitleContext = React.createContext<((page: string | undefined) => void) | null>(null);

/**
 * Titles the browser tab after the app, and after the page shown in it once that page names itself
 * (`usePageTitle`). The previous title comes back when it goes away.
 */
export function DocumentTitle({
  appName,
  children,
}: {
  appName: string;
  children: React.ReactNode;
}) {
  const [page, setPage] = React.useState<string>();

  // First: what the tab was called before, to give it back.
  React.useEffect(() => {
    const previous = document.title;
    return () => {
      document.title = previous;
    };
  }, []);

  React.useEffect(() => {
    document.title = documentTitle(appName, page);
  }, [appName, page]);

  return <PageTitleContext.Provider value={setPage}>{children}</PageTitleContext.Provider>;
}

/** Names the page shown in the browser tab, while it is shown (inside a `DocumentTitle`). */
export function usePageTitle(page: string | undefined) {
  const setPage = React.useContext(PageTitleContext);
  React.useEffect(() => {
    if (!setPage || page === undefined) return;
    setPage(page);
    return () => setPage(undefined);
  }, [setPage, page]);
}
