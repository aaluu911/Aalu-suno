import { X } from 'lucide-react';
import { useEffect } from 'react';
import { UploadWorkspace } from './UploadWorkspace';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UploadModal({ isOpen, onClose }: UploadModalProps) {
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
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sw-panel-enter w-full max-w-3xl max-h-[86vh] flex flex-col rounded-xl bg-[#121212] border border-white/10 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">Upload Music</h2>
            <p className="text-xs text-[#B3B3B3] mt-0.5">
              Add MP3, WAV, OGG, M4A, or FLAC files directly to local browser storage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload modal"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#282828] transition-colors cursor-pointer"
          >
            <X size={19} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto sw-scroll p-6">
          <UploadWorkspace compact onComplete={onClose} />
        </div>
      </div>
    </div>
  );
}
