import {
  ArrowDown,
  ArrowUp,
  Download,
  GripVertical,
  Heart,
  Maximize2,
  PencilLine,
  Play,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useTheme } from '../context/ThemeContext';
import type { BoomIntensity, RouteView, Track } from '../types/music';
import { formatDuration } from '../utils/format';
import { CoverArt } from './CoverArt';
import { EqualizerBars } from './EqualizerBars';

type RingStyle = 'crisp' | 'soft' | 'cyber' | 'vinyl' | 'glass' | 'organic';

interface BoomRipple {
  id: number;
  x: number;
  y: number;
}

const VALID_RING_STYLES: ReadonlySet<RingStyle> = new Set([
  'crisp',
  'soft',
  'cyber',
  'vinyl',
  'glass',
  'organic',
]);

const BOOST_OPTIONS: ReadonlyArray<{ value: BoomIntensity; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'heavy', label: 'Heavy' },
];

interface RightPanelProps {
  onNavigate: (route: RouteView) => void;
  onEditTrack: (track: Track) => void;
}

export function RightPanel({ onNavigate, onEditTrack }: RightPanelProps) {
  const { getTrackById, toggleLike, updateTrackDetails, downloadTrack } = useLibrary();
  const { theme } = useTheme();
  const {
    currentTrack,
    currentTrackId,
    queueIds,
    isPlaying,
    rightPanelOpen,
    rightPanelTab,
    boomIntensity,
    effectsActive,
    setRightPanelOpen,
    setRightPanelTab,
    setBoomIntensity,
    openBoomOverlay,
    triggerBoom,
    playTrack,
    removeFromQueue,
    moveQueueItem,
    clearUpcomingQueue,
  } = usePlayer();

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [ripples, setRipples] = useState<BoomRipple[]>([]);
  const [ringStyle, setRingStyle] = useState<RingStyle>('crisp');

  const artStageRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);
  const rippleTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue('--boom-ring-style')
      .trim() as RingStyle;
    setRingStyle(VALID_RING_STYLES.has(raw) ? raw : 'crisp');
  }, [theme]);

  useEffect(() => {
    const timers = rippleTimersRef.current;
    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
      rippleTimersRef.current = [];
    };
  }, []);

  const spawnRipple = useCallback((x: number, y: number) => {
    const id = (rippleIdRef.current += 1);
    setRipples((prev) => [...prev.slice(-5), { id, x, y }]);
    const timer = window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 1050);
    rippleTimersRef.current.push(timer);
  }, []);

  const handleArtClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      spawnRipple(e.clientX - rect.left, e.clientY - rect.top);
      triggerBoom();
    },
    [spawnRipple, triggerBoom]
  );

  const handleCenterBoom = useCallback(() => {
    const stage = artStageRef.current;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      spawnRipple(rect.width / 2, rect.height / 2);
    }
    triggerBoom();
  }, [spawnRipple, triggerBoom]);

  if (!rightPanelOpen) return null;

  const currentQueueIndex = currentTrackId ? queueIds.indexOf(currentTrackId) : -1;
  const upcomingEntries = queueIds
    .map((id, idx) => ({ id, idx, track: getTrackById(id) }))
    .filter(
      (item): item is { id: string; idx: number; track: Track } =>
        Boolean(item.track) && item.idx > currentQueueIndex
    );

  const startEditingNotes = () => {
    if (!currentTrack) return;
    setNotesDraft(currentTrack.notes || '');
    setEditingNotes(true);
  };

  const saveNotes = async () => {
    if (!currentTrack) return;
    await updateTrackDetails(currentTrack.id, {
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      genre: currentTrack.genre,
      year: currentTrack.year,
      lyrics: currentTrack.lyrics,
      notes: notesDraft,
    });
    setEditingNotes(false);
  };

  return (
    <aside
      aria-label="Contextual player panel"
      className="sw-surface hidden lg:flex flex-col w-[300px] xl:w-[324px] shrink-0 rounded-lg overflow-hidden h-full"
    >
      {/* Header tabs */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setRightPanelTab('nowPlaying')}
            style={{
              color:
                rightPanelTab === 'nowPlaying'
                  ? 'var(--sw-text)'
                  : 'var(--sw-text-secondary)',
              borderBottomColor:
                rightPanelTab === 'nowPlaying' ? 'var(--sw-accent)' : 'transparent',
            }}
            className="text-sm font-bold transition-colors cursor-pointer pb-1 border-b-2"
          >
            Now Playing
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('queue')}
            style={{
              color:
                rightPanelTab === 'queue'
                  ? 'var(--sw-text)'
                  : 'var(--sw-text-secondary)',
              borderBottomColor:
                rightPanelTab === 'queue' ? 'var(--sw-accent)' : 'transparent',
            }}
            className="text-sm font-bold transition-colors cursor-pointer pb-1 border-b-2"
          >
            Queue
          </button>
        </div>

        <button
          type="button"
          aria-label="Close panel"
          onClick={() => setRightPanelOpen(false)}
          style={{ color: 'var(--sw-text-secondary)' }}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
        >
          <X size={17} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto sw-scroll px-4 pb-5">
        {rightPanelTab === 'nowPlaying' ? (
          currentTrack ? (
            <div className="space-y-5 sw-panel-enter">
              {/* Interactive beat-synced cover art stage */}
              <div className="relative pt-1">
                {effectsActive && isPlaying && (
                  <div
                    aria-hidden="true"
                    className="sw-boom-glow-ring pointer-events-none absolute -inset-2 rounded-2xl blur-xl"
                    style={{
                      background:
                        'radial-gradient(circle, var(--boom-glow) 0%, var(--boom-halo) 48%, transparent 74%)',
                    }}
                  />
                )}

                <div
                  ref={artStageRef}
                  role="button"
                  tabIndex={0}
                  onClick={handleArtClick}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCenterBoom();
                    }
                  }}
                  aria-label={`Trigger boom pulse on ${currentTrack.title}`}
                  title="Click artwork to trigger a boom pulse"
                  className={`group relative w-full aspect-square rounded-lg overflow-hidden cursor-pointer select-none ${
                    effectsActive && isPlaying ? 'sw-boom-art' : ''
                  }`}
                  style={
                    effectsActive && isPlaying
                      ? {
                          boxShadow:
                            '0 12px 32px -6px var(--boom-glow), 0 0 0 1px var(--sw-border)',
                        }
                      : undefined
                  }
                >
                  <CoverArt
                    src={currentTrack.coverArtUrl}
                    alt={currentTrack.title}
                    className="w-full h-full shadow-xl pointer-events-none"
                    iconSize={48}
                    rounded="lg"
                  />

                  {/* Shockwave ripples */}
                  {ripples.map((r) => (
                    <span
                      key={r.id}
                      aria-hidden="true"
                      className={`pointer-events-none absolute w-24 h-24 rounded-full sw-ripple-${ringStyle}`}
                      style={{ left: r.x, top: r.y }}
                    />
                  ))}

                  {/* Expand to full-screen Boom View */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openBoomOverlay();
                    }}
                    aria-label="Open full-screen Boom View"
                    title="Expand Boom View"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center bg-black/55 text-white hover:bg-black/75 opacity-85 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={openBoomOverlay}
                    title="Open expanded Boom View"
                    className="block max-w-full text-left hover:underline cursor-pointer"
                  >
                    <h2
                      className="text-xl font-bold leading-tight truncate"
                      style={{ color: 'var(--sw-text)' }}
                    >
                      {currentTrack.title}
                    </h2>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'artist', name: currentTrack.artist })}
                    style={{ color: 'var(--sw-text-secondary)' }}
                    className="text-sm hover:underline mt-0.5 truncate block cursor-pointer"
                  >
                    {currentTrack.artist}
                  </button>
                  <p
                    className="text-xs mt-1.5"
                    style={{ color: 'var(--sw-text-muted)' }}
                  >
                    {currentTrack.album}
                    {currentTrack.year ? ` · ${currentTrack.year}` : ''}
                    {currentTrack.genre ? ` · ${currentTrack.genre}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleLike(currentTrack.id)}
                    aria-label={currentTrack.isLiked ? 'Unlike song' : 'Like song'}
                    title={currentTrack.isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                    style={{
                      color: currentTrack.isLiked
                        ? 'var(--sw-accent)'
                        : 'var(--sw-text-secondary)',
                    }}
                    className="p-2 rounded-full hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
                  >
                    <Heart
                      size={19}
                      fill={currentTrack.isLiked ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadTrack(currentTrack)}
                    aria-label={`Download ${currentTrack.title}`}
                    title="Download audio file"
                    style={{ color: 'var(--sw-text-secondary)' }}
                    className="p-2 rounded-full hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
                  >
                    <Download size={18} />
                  </button>
                </div>
              </div>

              {/* Compact Boom trigger & Boom Boost selector */}
              <div className="sw-elevated rounded-lg px-3 py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCenterBoom}
                  title="Trigger bass punch & shockwave"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer shrink-0"
                  style={{
                    background: 'var(--accent-primary)',
                    color: 'var(--sw-accent-contrast)',
                  }}
                >
                  <Zap size={13} fill="currentColor" strokeWidth={1.8} />
                  <span>Boom</span>
                </button>

                <div
                  role="group"
                  aria-label="Boom Boost intensity"
                  className="inline-flex items-center p-0.5 rounded-full gap-0.5"
                  style={{ background: 'var(--sw-surface-subtle)' }}
                >
                  {BOOST_OPTIONS.map((opt) => {
                    const active = boomIntensity === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBoomIntensity(opt.value)}
                        aria-pressed={active}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer"
                        style={
                          active
                            ? {
                                background: 'var(--bg-elevated)',
                                color: 'var(--sw-text)',
                                boxShadow: '0 1px 4px rgba(0,0,0,0.22)',
                              }
                            : {
                                color: 'var(--sw-text-secondary)',
                              }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Artist notes / bio card */}
              <div className="sw-elevated rounded-lg p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3
                    className="text-sm font-semibold"
                    style={{ color: 'var(--sw-text)' }}
                  >
                    Track notes
                  </h3>
                  {!editingNotes && (
                    <button
                      type="button"
                      onClick={startEditingNotes}
                      style={{ color: 'var(--sw-text-secondary)' }}
                      className="text-xs font-medium hover:opacity-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PencilLine size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                {editingNotes ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      rows={4}
                      placeholder="Add artist bio, production notes, or credits..."
                      className="sw-input w-full rounded-md p-2.5 text-xs resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNotes(false)}
                        style={{ color: 'var(--sw-text-secondary)' }}
                        className="px-3 py-1.5 rounded-full text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveNotes()}
                        style={{
                          background: 'var(--sw-accent)',
                          color: 'var(--sw-accent-contrast)',
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p
                    className="text-xs leading-relaxed whitespace-pre-wrap"
                    style={{ color: 'var(--sw-text-secondary)' }}
                  >
                    {currentTrack.notes ||
                      'No notes added yet. Click Edit to save artist details, credits, or personal notes locally.'}
                  </p>
                )}
              </div>

              {/* Lyrics preview if present */}
              {currentTrack.lyrics && (
                <div className="sw-elevated rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3
                      className="text-sm font-semibold"
                      style={{ color: 'var(--sw-text)' }}
                    >
                      Lyrics
                    </h3>
                    <button
                      type="button"
                      onClick={() => onEditTrack(currentTrack)}
                      style={{ color: 'var(--sw-text-secondary)' }}
                      className="text-xs hover:underline cursor-pointer"
                    >
                      Edit details
                    </button>
                  </div>
                  <p
                    className="text-xs leading-relaxed whitespace-pre-wrap"
                    style={{ color: 'var(--sw-text-secondary)' }}
                  >
                    {currentTrack.lyrics}
                  </p>
                </div>
              )}

              {/* Quick track metadata */}
              <div
                className="flex items-center justify-between text-xs pt-2 tabular-nums"
                style={{
                  color: 'var(--sw-text-muted)',
                  borderTop: '1px solid var(--sw-border)',
                }}
              >
                <span>Plays: {currentTrack.playCount}</span>
                <span className="truncate max-w-[160px]">{currentTrack.fileName}</span>
              </div>
            </div>
          ) : (
            <div
              className="h-full flex flex-col items-center justify-center text-center py-16"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              <p
                className="text-sm font-semibold"
                style={{ color: 'var(--sw-text)' }}
              >
                Nothing playing
              </p>
              <p
                className="text-xs mt-1"
                style={{ color: 'var(--sw-text-muted)' }}
              >
                Upload a song and press play to inspect details here.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-5 sw-panel-enter">
            {currentTrack && (
              <div>
                <p
                  className="text-xs font-semibold mb-2"
                  style={{ color: 'var(--sw-text-secondary)' }}
                >
                  Now playing
                </p>
                <div
                  className="flex items-center gap-3 p-2 rounded-md"
                  style={{ background: 'var(--sw-surface-subtle)' }}
                >
                  <CoverArt
                    src={currentTrack.coverArtUrl}
                    alt={currentTrack.title}
                    className="w-10 h-10"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: 'var(--sw-accent)' }}
                    >
                      {currentTrack.title}
                    </p>
                    <p
                      className="text-xs truncate"
                      style={{ color: 'var(--sw-text-secondary)' }}
                    >
                      {currentTrack.artist}
                    </p>
                  </div>
                  {isPlaying && <EqualizerBars active className="mr-1 shrink-0" />}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <p
                  className="text-xs font-semibold"
                  style={{ color: 'var(--sw-text-secondary)' }}
                >
                  Next up ({upcomingEntries.length})
                </p>
                {upcomingEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={clearUpcomingQueue}
                    style={{ color: 'var(--sw-text-secondary)' }}
                    className="text-xs hover:underline cursor-pointer"
                  >
                    Clear queue
                  </button>
                )}
              </div>

              {upcomingEntries.length === 0 ? (
                <p
                  className="text-xs py-6 text-center"
                  style={{ color: 'var(--sw-text-muted)' }}
                >
                  No upcoming tracks in the queue.
                </p>
              ) : (
                <div className="space-y-1">
                  {upcomingEntries.map((item, pos) => (
                    <div
                      key={`${item.id}-${item.idx}`}
                      draggable
                      onDragStart={() => setDragIndex(item.idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIndex(item.idx);
                      }}
                      onDragLeave={() => setDragOverIndex(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null && dragIndex !== item.idx) {
                          moveQueueItem(dragIndex, item.idx);
                        }
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      style={{
                        background:
                          dragOverIndex === item.idx
                            ? 'var(--sw-hover)'
                            : 'transparent',
                        outline:
                          dragOverIndex === item.idx
                            ? '1px solid var(--sw-accent)'
                            : 'none',
                      }}
                      className="group flex items-center gap-2 p-2 rounded-md transition-colors hover:bg-[var(--sw-surface-subtle)]"
                    >
                      <span
                        title="Drag to reorder"
                        style={{ color: 'var(--sw-text-muted)' }}
                        className="cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical size={14} />
                      </span>

                      <button
                        type="button"
                        onClick={() => void playTrack(item.track.id)}
                        className="relative w-9 h-9 rounded overflow-hidden shrink-0 cursor-pointer"
                        title={`Play ${item.track.title}`}
                      >
                        <CoverArt
                          src={item.track.coverArtUrl}
                          alt={item.track.title}
                          className="w-9 h-9"
                          iconSize={14}
                        />
                        <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                          <Play size={14} fill="currentColor" strokeWidth={0} />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: 'var(--sw-text)' }}
                        >
                          {item.track.title}
                        </p>
                        <p
                          className="text-xs truncate tabular-nums"
                          style={{ color: 'var(--sw-text-secondary)' }}
                        >
                          {item.track.artist} · {formatDuration(item.track.duration)}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          disabled={pos === 0}
                          aria-label="Move up"
                          onClick={() => moveQueueItem(item.idx, upcomingEntries[pos - 1].idx)}
                          style={{ color: 'var(--sw-text-secondary)' }}
                          className="p-1 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={pos === upcomingEntries.length - 1}
                          aria-label="Move down"
                          onClick={() => moveQueueItem(item.idx, upcomingEntries[pos + 1].idx)}
                          style={{ color: 'var(--sw-text-secondary)' }}
                          className="p-1 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove from queue"
                          onClick={() => removeFromQueue(item.idx)}
                          style={{ color: 'var(--sw-text-secondary)' }}
                          className="p-1 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
