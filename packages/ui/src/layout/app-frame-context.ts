import * as React from 'react';

/**
 * What `AppFrame` lets the parts it holds tell it: an `AssistantDock` says it is shown, so the
 * toasts rise above its bar.
 */
export interface AppFrameSlots {
  setAssistantShown: (shown: boolean) => void;
}

export const AppFrameSlotsContext = React.createContext<AppFrameSlots | null>(null);

/** Tells the frame, while mounted, that the assistant's bar is shown. */
export function useAssistantShown(): void {
  const slots = React.useContext(AppFrameSlotsContext);
  React.useEffect(() => {
    if (!slots) return;
    slots.setAssistantShown(true);
    return () => slots.setAssistantShown(false);
  }, [slots]);
}
