import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useLibrary();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[120] flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-md"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          style={{ color: 'var(--sw-text)' }}
          className="sw-menu sw-panel-enter pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium shadow-2xl"
        >
          {toast.variant === 'success' ? (
            <CheckCircle2
              size={16}
              style={{ color: 'var(--sw-accent)' }}
              className="shrink-0"
            />
          ) : toast.variant === 'error' ? (
            <XCircle size={16} className="text-red-400 shrink-0" />
          ) : (
            <Info
              size={16}
              style={{ color: 'var(--sw-text-secondary)' }}
              className="shrink-0"
            />
          )}
          <span className="truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="ml-1 opacity-75 hover:opacity-100 transition-opacity shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
