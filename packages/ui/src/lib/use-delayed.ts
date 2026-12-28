import * as React from 'react';

/** Under 150 ms, nothing shows: a wait that short is not one. */
export function useDelayed(milliseconds = 150): boolean {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const timer = setTimeout(() => setReady(true), milliseconds);
    return () => clearTimeout(timer);
  }, [milliseconds]);
  return ready;
}
