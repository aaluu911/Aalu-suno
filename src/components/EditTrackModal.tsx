import { Download, ImagePlus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useLibrary } from '../context/LibraryContext';
import type { Track } from '../types/music';
import { isValidImageFile } from '../utils/format';
import { COMMON_GENRES } from '../utils/genres';

interface EditTrackModalProps {
  track: Track | null;
  onClose: () => void;
}

export function EditTrackModal({ track, onClose }: EditTrackModalProps) {
  const { updateTrackDetails, downloadTrack } = useLibrary();

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('Other');
  const [year, setYear] = useState('');
  const [notes, setNotes] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!track) return;
    setTitle(track.title);
    setArtist(track.artist);
    setAlbum(track.album);
    setGenre(track.genre || 'Other');
    setYear(track.year ? String(track.year) : '');
    setNotes(track.notes ?? '');
    setLyrics(track.lyrics ?? '');
    setCoverFile(null);
    setPreviewUrl(track.coverArtUrl ?? null);
    setRemoveCover(false);
    setError(null);
  }, [track]);

  useEffect(() => {
    if (!track) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [track, onClose]);

  if (!track) return null;

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    if (!isValidImageFile(file)) {
      setError('Please select a JPG, PNG, or WebP image.');
      return;
    }
    setError(null);
    setCoverFile(file);
    setRemoveCover(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Track title cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      const parsedYear = Number.parseInt(year, 10);
      await updateTrackDetails(track.id, {
        title,
        artist,
        album,
        genre,
        year: Number.isFinite(parsedYear) && parsedYear > 1900 ? parsedYear : undefined,
        notes,
        lyrics,
        coverFile,
        removeCover,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit song details"
      style={{ background: 'var(--sw-overlay)' }}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="sw-modal sw-panel-enter w-full max-w-xl max-h-[88vh] overflow-y-auto sw-scroll rounded-xl shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2
            className="text-xl font-bold"
            style={{ color: 'var(--sw-text)' }}
          >
            Edit song details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            style={{ color: 'var(--sw-text-secondary)' }}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <label
              className="relative w-32 h-32 rounded-lg overflow-hidden flex flex-col items-center justify-center gap-1 cursor-pointer"
              style={{
                background: 'var(--sw-elevated)',
                border: '1px solid var(--sw-border)',
                color: 'var(--sw-text-secondary)',
              }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Cover art preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <ImagePlus size={24} />
                  <span className="text-[11px]">Cover art</span>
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
                <Trash2 size={12} /> Remove
              </button>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sw-input w-full h-9 px-3 rounded-md text-sm"
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Artist
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="sw-input w-full h-9 px-3 rounded-md text-sm"
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Album
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="sw-input w-full h-9 px-3 rounded-md text-sm"
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="sw-input w-full h-9 px-2.5 rounded-md text-sm"
              >
                {COMMON_GENRES.map((g) => (
                  <option
                    key={g}
                    value={g}
                    style={{ background: 'var(--sw-modal-bg)', color: 'var(--sw-text)' }}
                  >
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Year
              </label>
              <input
                type="number"
                min={1900}
                max={2100}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="sw-input w-full h-9 px-3 rounded-md text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label
              className="block text-xs font-medium mb-1"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              Artist bio / track notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes displayed in Now Playing"
              className="sw-input w-full px-3 py-2 rounded-md text-sm resize-none"
            />
          </div>

          <div>
            <label
              className="block text-xs font-medium mb-1"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              Custom lyrics
            </label>
            <textarea
              rows={3}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Optional lyrics"
              className="sw-input w-full px-3 py-2 rounded-md text-sm resize-none"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3"
          style={{ borderTop: '1px solid var(--sw-border)' }}
        >
          <button
            type="button"
            onClick={() => void downloadTrack(track)}
            style={{
              border: '1px solid var(--sw-border-strong)',
              color: 'var(--sw-text)',
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
          >
            <Download size={14} style={{ color: 'var(--sw-accent)' }} />
            <span>Download Track</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              style={{ color: 'var(--sw-text)' }}
              className="px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: 'var(--sw-accent)',
                color: 'var(--sw-accent-contrast)',
              }}
              className="px-6 py-2.5 rounded-full text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
