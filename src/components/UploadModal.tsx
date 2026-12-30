import { X } from 'lucide-react';
import { useEffect } from 'react';
import { UploadWorkspace } from './UploadWorkspace';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFiles?: File[] | null;
  onInitialFilesHandled?: () => void;
}

export function UploadModal({
  isOpen,
  onClose,
  initialFiles,
  onInitialFilesHandled,
}: UploadModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload songs"
      style={{ background: 'var(--sw-overlay)' }}
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sw-modal sw-panel-enter w-full max-w-3xl max-h-[86vh] flex flex-col rounded-xl shadow-2xl overflow-hidden"
      >
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: '1px solid var(--sw-border)' }}
        >
          <div>
            <h2
              className="text-lg font-bold"
              style={{ color: 'var(--sw-text)' }}
            >
              Upload Music
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              Add MP3, WAV, OGG, M4A, or FLAC files directly to local browser storage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload modal"
            style={{ color: 'var(--sw-text-secondary)' }}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
          >
            <X size={19} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto sw-scroll p-6">
          <UploadWorkspace
            compact
            onComplete={onClose}
            initialFiles={initialFiles}
            onInitialFilesHandled={onInitialFilesHandled}
          />
        </div>
      </div>
    </div>
  );
}
