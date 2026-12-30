import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Music,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import {
  cleanFileNameToTitle,
  createId,
  detectAudioDuration,
  formatBytes,
  formatDuration,
  isValidAudioFile,
  isValidImageFile,
} from '../utils/format';
import { COMMON_GENRES } from '../utils/genres';

interface DraftUploadItem {
  draftId: string;
  file: File;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  lyrics: string;
  notes: string;
  duration: number;
  coverFile: File | null;
  coverPreviewUrl: string | null;
  status: 'ready' | 'saving' | 'saved' | 'error';
  error?: string;
}

interface UploadWorkspaceProps {
  onComplete?: () => void;
  compact?: boolean;
  initialFiles?: File[] | null;
  onInitialFilesHandled?: () => void;
}

export function UploadWorkspace({
  onComplete,
  compact = false,
  initialFiles,
  onInitialFilesHandled,
}: UploadWorkspaceProps) {
  const { addUploadedTrack, showToast } = useLibrary();
  const [drafts, setDrafts] = useState<DraftUploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const handleFilesSelected = useCallback(async (fileList: FileList | File[]) => {
    setValidationError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const valid: File[] = [];
    const rejected: string[] = [];

    for (const f of files) {
      if (isValidAudioFile(f)) {
        valid.push(f);
      } else {
        rejected.push(f.name);
      }
    }

    if (rejected.length > 0) {
      setValidationError(
        `Unsupported format skipped: ${rejected.slice(0, 3).join(', ')}${
          rejected.length > 3 ? ` (+${rejected.length - 3} more)` : ''
        }. Supported formats: MP3, WAV, OGG, M4A, FLAC.`
      );
    }

    if (valid.length === 0) return;

    setIsProcessingFiles(true);
    const nextDrafts: DraftUploadItem[] = [];

    for (const file of valid) {
      const duration = await detectAudioDuration(file);
      const { title, artist } = cleanFileNameToTitle(file.name);
      nextDrafts.push({
        draftId: createId('draft'),
        file,
        title,
        artist,
        album: 'Local Library',
        genre: 'Other',
        year: String(new Date().getFullYear()),
        lyrics: '',
        notes: '',
        duration,
        coverFile: null,
        coverPreviewUrl: null,
        status: 'ready',
      });
    }

    setDrafts((prev) => [...prev, ...nextDrafts]);
    setIsProcessingFiles(false);
  }, []);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      void handleFilesSelected(initialFiles);
      onInitialFilesHandled?.();
    }
  }, [handleFilesSelected, initialFiles, onInitialFilesHandled]);

  const updateDraft = <K extends keyof DraftUploadItem>(
    draftId: string,
    key: K,
    value: DraftUploadItem[K]
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, [key]: value } : d))
    );
  };

  const handleCoverPick = (draftId: string, file: File | null) => {
    if (!file) return;
    if (!isValidImageFile(file)) {
      setValidationError('Cover art must be a JPG, PNG, or WebP image.');
      return;
    }
    setValidationError(null);
    const preview = URL.createObjectURL(file);
    previewUrlsRef.current.push(preview);
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.draftId !== draftId) return d;
        if (d.coverPreviewUrl) URL.revokeObjectURL(d.coverPreviewUrl);
        return { ...d, coverFile: file, coverPreviewUrl: preview };
      })
    );
  };

  const removeDraft = (draftId: string) => {
    setDrafts((prev) => {
      const target = prev.find((d) => d.draftId === draftId);
      if (target?.coverPreviewUrl) {
        URL.revokeObjectURL(target.coverPreviewUrl);
      }
      return prev.filter((d) => d.draftId !== draftId);
    });
  };

  const saveAllDrafts = async () => {
    const pending = drafts.filter((d) => d.status !== 'saved');
    if (pending.length === 0) return;

    setIsSavingAll(true);
    setSaveProgress(0);
    let savedCount = 0;

    for (let i = 0; i < pending.length; i += 1) {
      const item = pending[i];
      updateDraft(item.draftId, 'status', 'saving');
      try {
        const parsedYear = Number.parseInt(item.year, 10);
        await addUploadedTrack({
          file: item.file,
          title: item.title,
          artist: item.artist,
          album: item.album,
          genre: item.genre,
          year: Number.isFinite(parsedYear) && parsedYear > 1900 ? parsedYear : undefined,
          duration: item.duration,
          lyrics: item.lyrics,
          notes: item.notes,
          coverFile: item.coverFile,
        });
        updateDraft(item.draftId, 'status', 'saved');
        savedCount += 1;
      } catch (err) {
        updateDraft(item.draftId, 'status', 'error');
        updateDraft(
          item.draftId,
          'error',
          err instanceof Error ? err.message : 'Failed to store audio file in IndexedDB.'
        );
      }
      setSaveProgress(Math.round(((i + 1) / pending.length) * 100));
    }

    setIsSavingAll(false);
    if (savedCount > 0) {
      showToast(
        `Saved ${savedCount} ${savedCount === 1 ? 'song' : 'songs'} to your local library.`,
        'success'
      );
      if (onComplete) {
        window.setTimeout(() => {
          onComplete();
        }, 350);
      }
    }
  };

  const pendingCount = drafts.filter((d) => d.status !== 'saved').length;

  return (
    <div className="space-y-5">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files) {
            void handleFilesSelected(e.dataTransfer.files);
          }
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        style={{
          background: isDragging ? 'var(--sw-accent-soft)' : 'var(--sw-elevated)',
          borderColor: isDragging ? 'var(--sw-accent)' : 'var(--sw-border-strong)',
        }}
        className={`rounded-xl border-2 border-dashed transition-colors cursor-pointer flex flex-col items-center justify-center text-center ${
          compact ? 'px-6 py-8' : 'px-8 py-14'
        }`}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
          style={{
            background: 'var(--sw-accent-soft)',
            color: 'var(--sw-accent)',
          }}
        >
          <Upload size={22} />
        </div>
        <p
          className="text-base font-semibold"
          style={{ color: 'var(--sw-text)' }}
        >
          {isProcessingFiles
            ? 'Reading audio metadata...'
            : 'Drop audio files here or click to browse'}
        </p>
        <p
          className="text-xs mt-1.5"
          style={{ color: 'var(--sw-text-secondary)' }}
        >
          MP3, WAV, OGG, M4A, FLAC · Stored privately on this device in IndexedDB
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".mp3,.wav,.ogg,.m4a,.flac,audio/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      {/* Validation error */}
      {validationError && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/30 text-sm text-red-400">
          <AlertCircle size={17} className="shrink-0 mt-0.5" />
          <p className="flex-1 text-xs leading-relaxed">{validationError}</p>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="hover:opacity-75 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Save progress bar */}
      {isSavingAll && (
        <div className="space-y-1.5">
          <div
            className="flex items-center justify-between text-xs tabular-nums"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            <span>Saving tracks to IndexedDB...</span>
            <span>{saveProgress}%</span>
          </div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ background: 'var(--sw-track-rail)' }}
          >
            <div
              style={{ width: `${saveProgress}%`, background: 'var(--sw-accent)' }}
              className="h-full transition-all duration-200"
            />
          </div>
        </div>
      )}

      {/* Draft metadata queue */}
      {drafts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p
              className="text-sm font-semibold"
              style={{ color: 'var(--sw-text)' }}
            >
              Selected tracks ({drafts.length})
            </p>
            <button
              type="button"
              onClick={() => {
                drafts.forEach((d) => {
                  if (d.coverPreviewUrl) URL.revokeObjectURL(d.coverPreviewUrl);
                });
                setDrafts([]);
              }}
              style={{ color: 'var(--sw-text-secondary)' }}
              className="text-xs hover:underline cursor-pointer"
            >
              Clear list
            </button>
          </div>

          <div className="space-y-3">
            {drafts.map((item) => (
              <div
                key={item.draftId}
                className="sw-elevated rounded-lg p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <label
                      className="relative w-14 h-14 rounded-md overflow-hidden flex items-center justify-center cursor-pointer group shrink-0"
                      style={{
                        background: 'var(--sw-input-bg)',
                        border: '1px solid var(--sw-border)',
                      }}
                      title="Choose cover image"
                    >
                      {item.coverPreviewUrl ? (
                        <img
                          src={item.coverPreviewUrl}
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImagePlus
                          size={18}
                          style={{ color: 'var(--sw-text-secondary)' }}
                        />
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleCoverPick(item.draftId, e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    <div className="min-w-0">
                      <p
                        className="text-xs truncate flex items-center gap-1.5"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        <Music size={12} className="shrink-0" />
                        <span className="truncate">{item.file.name}</span>
                      </p>
                      <p
                        className="text-xs mt-0.5 tabular-nums"
                        style={{ color: 'var(--sw-text-muted)' }}
                      >
                        {formatDuration(item.duration)} · {formatBytes(item.file.size)}
                      </p>
                      {item.status === 'saved' && (
                        <p
                          className="text-xs mt-1 inline-flex items-center gap-1"
                          style={{ color: 'var(--sw-accent)' }}
                        >
                          <CheckCircle2 size={12} /> Saved to library
                        </p>
                      )}
                      {item.status === 'error' && (
                        <p className="text-xs text-red-400 mt-1">{item.error}</p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Remove file"
                    onClick={() => removeDraft(item.draftId)}
                    style={{ color: 'var(--sw-text-secondary)' }}
                    className="p-2 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {item.status !== 'saved' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="lg:col-span-2">
                      <label
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        Title
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateDraft(item.draftId, 'title', e.target.value)}
                        className="sw-input w-full h-9 px-3 rounded-md text-sm"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        Artist
                      </label>
                      <input
                        type="text"
                        value={item.artist}
                        onChange={(e) => updateDraft(item.draftId, 'artist', e.target.value)}
                        className="sw-input w-full h-9 px-3 rounded-md text-sm"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        Album
                      </label>
                      <input
                        type="text"
                        value={item.album}
                        onChange={(e) => updateDraft(item.draftId, 'album', e.target.value)}
                        className="sw-input w-full h-9 px-3 rounded-md text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          className="block text-[11px] font-medium mb-1"
                          style={{ color: 'var(--sw-text-secondary)' }}
                        >
                          Genre
                        </label>
                        <select
                          value={item.genre}
                          onChange={(e) => updateDraft(item.draftId, 'genre', e.target.value)}
                          className="sw-input w-full h-9 px-2 rounded-md text-sm"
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
                          className="block text-[11px] font-medium mb-1"
                          style={{ color: 'var(--sw-text-secondary)' }}
                        >
                          Year
                        </label>
                        <input
                          type="number"
                          min={1900}
                          max={2100}
                          value={item.year}
                          onChange={(e) => updateDraft(item.draftId, 'year', e.target.value)}
                          className="sw-input w-full h-9 px-2.5 rounded-md text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-5">
                      <label
                        className="block text-[11px] font-medium mb-1"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        Custom lyrics (optional)
                      </label>
                      <textarea
                        rows={2}
                        value={item.lyrics}
                        onChange={(e) => updateDraft(item.draftId, 'lyrics', e.target.value)}
                        placeholder="Paste lyrics or timestamps..."
                        className="sw-input w-full px-3 py-2 rounded-md text-xs resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {pendingCount > 0 && (
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isSavingAll}
                onClick={() => void saveAllDrafts()}
                style={{
                  background: 'var(--sw-accent)',
                  color: 'var(--sw-accent-contrast)',
                }}
                className="px-6 py-2.5 rounded-full text-sm font-bold disabled:opacity-50 hover:scale-[1.02] transition-transform cursor-pointer"
              >
                {isSavingAll
                  ? 'Saving...'
                  : `Save ${pendingCount} ${pendingCount === 1 ? 'Song' : 'Songs'} to Library`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
