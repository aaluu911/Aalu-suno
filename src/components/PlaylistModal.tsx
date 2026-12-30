import { ImagePlus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Playlist } from '../types/music';
import { isValidImageFile } from '../utils/format';

interface PlaylistModalProps {
  isOpen: boolean;
  editingPlaylist?: Playlist | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    description: string;
    coverFile?: File | null;
    removeCover?: boolean;
  }) => Promise<void>;
}

export function PlaylistModal({
  isOpen,
  editingPlaylist,
  onClose,
  onSave,
}: PlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(editingPlaylist?.name ?? '');
    setDescription(editingPlaylist?.description ?? '');
    setCoverFile(null);
    setPreviewUrl(editingPlaylist?.coverArtUrl ?? null);
    setRemoveCover(false);
    setError(null);
  }, [editingPlaylist, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    if (!isValidImageFile(file)) {
      setError('Please pick a JPG, PNG, or WebP image.');
      return;
    }
    setError(null);
    setCoverFile(file);
    setRemoveCover(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Playlist name is required.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ name, description, coverFile, removeCover });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingPlaylist ? 'Edit playlist' : 'Create playlist'}
      style={{ background: 'var(--sw-overlay)' }}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="sw-modal sw-panel-enter w-full max-w-lg rounded-xl shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2
            className="text-xl font-bold"
            style={{ color: 'var(--sw-text)' }}
          >
            {editingPlaylist ? 'Edit details' : 'Create playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{ color: 'var(--sw-text-secondary)' }}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <label
              className="relative w-36 h-36 rounded-lg overflow-hidden flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              style={{
                background: 'var(--sw-elevated)',
                border: '1px solid var(--sw-border)',
                color: 'var(--sw-text-secondary)',
              }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Playlist cover"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <ImagePlus size={28} />
                  <span className="text-xs font-medium">Choose photo</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleImagePick(e.target.files?.[0] ?? null)}
              />
            </label>
            {previewUrl && (
              <button
                type="button"
                onClick={() => {
                  setCoverFile(null);
                  setPreviewUrl(null);
                  setRemoveCover(true);
                }}
                style={{ color: 'var(--sw-text-secondary)' }}
                className="text-xs hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={12} /> Remove image
              </button>
            )}
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Name
              </label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Playlist"
                className="sw-input w-full h-10 px-3 rounded-md text-sm"
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add an optional description"
                className="sw-input w-full px-3 py-2 rounded-md text-sm resize-none"
              />
            </div>
          </div>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            style={{ color: 'var(--sw-text)' }}
            className="px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: 'var(--sw-cta-bg)',
              color: 'var(--sw-cta-text)',
            }}
            className="px-6 py-2.5 rounded-full text-sm font-bold hover:scale-[1.03] active:scale-[0.98] disabled:opacity-50 transition-transform cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
