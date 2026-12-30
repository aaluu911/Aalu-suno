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
          className="sw-panel-enter pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#242424] text-white text-sm font-medium shadow-2xl border border-white/10"
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 size={16} className="text-[#1DB954] shrink-0" />
          ) : toast.variant === 'error' ? (
            <XCircle size={16} className="text-red-400 shrink-0" />
          ) : (
            <Info size={16} className="text-[#B3B3B3] shrink-0" />
          )}
          <span className="truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="ml-1 text-[#B3B3B3] hover:text-white transition-colors shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
