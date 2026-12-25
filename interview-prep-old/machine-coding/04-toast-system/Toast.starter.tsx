// Intentional TODO starter; provider methods fail loudly until implemented.
import { createContext, useContext } from 'react';
import type { PropsWithChildren } from 'react';

type Variant = 'success' | 'error' | 'info' | 'warning';
export type Toast = { id: string; message: string; variant: Variant; duration: number };
type ToastApi = {
  show: (message: string, options?: { variant?: Variant; duration?: number }) => string;
  success: (message: string) => string;
  error: (message: string) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};
const ToastApiContext = createContext<ToastApi | null>(null);

export function useToast() {
  const api = useContext(ToastApiContext);
  if (!api) throw new Error('useToast must be used within ToastProvider');
  return api;
}

function unfinished(): never {
  throw new Error('TODO: implement toast API');
}
const unfinishedApi: ToastApi = {
  show: unfinished,
  success: unfinished,
  error: unfinished,
  dismiss: unfinished,
  dismissAll: unfinished,
};

export function ToastProvider({ children }: PropsWithChildren) {
  // TODO: Own the toast list and timers, exposing stable API callbacks.
  // TODO: Clear timers on dismiss, dismissAll, and provider unmount.
  // TODO: Add the viewport; portal and remaining-time pause are stretch work.
  return <ToastApiContext.Provider value={unfinishedApi}>{children}</ToastApiContext.Provider>;
}

// Mount Demo inside ToastProvider in an existing React sandbox.
export function Demo() {
  const toast = useToast();
  return (
    <div>
      <button type="button" onClick={() => toast.success('Saved')}>Success</button>
      <button type="button" onClick={() => toast.error('Save failed')}>Error (sticky)</button>
      <button type="button" onClick={() => toast.dismissAll()}>Clear all</button>
    </div>
  );
}
