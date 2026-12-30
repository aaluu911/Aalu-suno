import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Heart,
  PencilLine,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { RouteView, Track } from '../types/music';
import { formatDuration } from '../utils/format';
import { CoverArt } from './CoverArt';
import { EqualizerBars } from './EqualizerBars';

interface RightPanelProps {
  onNavigate: (route: RouteView) => void;
  onEditTrack: (track: Track) => void;
}

export function RightPanel({ onNavigate, onEditTrack }: RightPanelProps) {
  const { getTrackById, toggleLike, updateTrackDetails } = useLibrary();
  const {
    currentTrack,
    currentTrackId,
    queueIds,
    isPlaying,
    rightPanelOpen,
    rightPanelTab,
    setRightPanelOpen,
    setRightPanelTab,
    playTrack,
    removeFromQueue,
    moveQueueItem,
    clearUpcomingQueue,
  } = usePlayer();

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');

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
      className="hidden lg:flex flex-col w-[300px] xl:w-[324px] shrink-0 bg-[#121212] rounded-lg overflow-hidden h-full"
    >
      {/* Header tabs */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setRightPanelTab('nowPlaying')}
            className={`text-sm font-bold transition-colors cursor-pointer pb-1 border-b-2 ${
              rightPanelTab === 'nowPlaying'
                ? 'text-white border-[#1DB954]'
                : 'text-[#B3B3B3] border-transparent hover:text-white'
            }`}
          >
            Now Playing
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('queue')}
            className={`text-sm font-bold transition-colors cursor-pointer pb-1 border-b-2 ${
              rightPanelTab === 'queue'
                ? 'text-white border-[#1DB954]'
                : 'text-[#B3B3B3] border-transparent hover:text-white'
            }`}
          >
            Queue
          </button>
        </div>

        <button
          type="button"
          aria-label="Close panel"
          onClick={() => setRightPanelOpen(false)}
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#282828] transition-colors cursor-pointer"
        >
          <X size={17} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto sw-scroll px-4 pb-5">
        {rightPanelTab === 'nowPlaying' ? (
          currentTrack ? (
            <div className="space-y-5 sw-panel-enter">
              <CoverArt
                src={currentTrack.coverArtUrl}
                alt={currentTrack.title}
                className="w-full aspect-square shadow-xl"
                iconSize={48}
                rounded="lg"
              />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-white leading-tight truncate">
                    {currentTrack.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'artist', name: currentTrack.artist })}
                    className="text-sm text-[#B3B3B3] hover:text-white hover:underline mt-0.5 truncate block cursor-pointer"
                  >
                    {currentTrack.artist}
                  </button>
                  <p className="text-xs text-[#727272] mt-1.5">
                    {currentTrack.album}
                    {currentTrack.year ? ` · ${currentTrack.year}` : ''}
                    {currentTrack.genre ? ` · ${currentTrack.genre}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleLike(currentTrack.id)}
                  aria-label={currentTrack.isLiked ? 'Unlike song' : 'Like song'}
                  className={`p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
                    currentTrack.isLiked
                      ? 'text-[#1DB954]'
                      : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  <Heart
                    size={20}
                    fill={currentTrack.isLiked ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              {/* Artist notes / bio card */}
              <div className="rounded-lg bg-[#181818] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Track notes</h3>
                  <div className="flex items-center gap-1">
                    {!editingNotes && (
                      <button
                        type="button"
                        onClick={startEditingNotes}
                        className="text-xs font-medium text-[#B3B3B3] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PencilLine size={13} />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                </div>

                {editingNotes ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      rows={4}
                      placeholder="Add artist bio, production notes, or credits..."
                      className="w-full rounded-md bg-[#242424] p-2.5 text-xs text-white placeholder-[#727272] focus:outline-none focus:ring-1 focus:ring-[#1DB954] resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNotes(false)}
                        className="px-3 py-1.5 rounded-full text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveNotes()}
                        className="px-3 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold hover:bg-[#1ed760] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#B3B3B3] leading-relaxed whitespace-pre-wrap">
                    {currentTrack.notes ||
                      'No notes added yet. Click Edit to save artist details, credits, or personal notes locally.'}
                  </p>
                )}
              </div>

              {/* Lyrics preview if present */}
              {currentTrack.lyrics && (
                <div className="rounded-lg bg-[#181818] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Lyrics</h3>
                    <button
                      type="button"
                      onClick={() => onEditTrack(currentTrack)}
                      className="text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
                    >
                      Edit details
                    </button>
                  </div>
                  <p className="text-xs text-[#B3B3B3] leading-relaxed whitespace-pre-wrap">
                    {currentTrack.lyrics}
                  </p>
                </div>
              )}

              {/* Quick stats */}
              <div className="flex items-center justify-between text-xs text-[#727272] pt-1 border-t border-white/[0.06] tabular-nums">
                <span>Plays: {currentTrack.playCount}</span>
                <span>{currentTrack.isDemo ? 'Synthetic demo WAV' : currentTrack.mimeType}</span>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 text-[#B3B3B3]">
              <p className="text-sm font-semibold text-white">Nothing playing</p>
              <p className="text-xs text-[#727272] mt-1">
                Select any track from your library to inspect details here.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-5 sw-panel-enter">
            {/* Currently playing */}
            {currentTrack && (
              <div>
                <p className="text-xs font-semibold text-[#B3B3B3] mb-2">Now playing</p>
                <div className="flex items-center gap-3 p-2 rounded-md bg-[#1f1f1f]">
                  <CoverArt
                    src={currentTrack.coverArtUrl}
                    alt={currentTrack.title}
                    className="w-10 h-10"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1DB954] truncate">
                      {currentTrack.title}
                    </p>
                    <p className="text-xs text-[#B3B3B3] truncate">{currentTrack.artist}</p>
                  </div>
                  {isPlaying && <EqualizerBars active className="mr-1 shrink-0" />}
                </div>
              </div>
            )}

            {/* Next in queue */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-[#B3B3B3]">
                  Next up ({upcomingEntries.length})
                </p>
                {upcomingEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={clearUpcomingQueue}
                    className="text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
                  >
                    Clear queue
                  </button>
                )}
              </div>

              {upcomingEntries.length === 0 ? (
                <p className="text-xs text-[#727272] py-6 text-center">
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
                      className={`group flex items-center gap-2 p-2 rounded-md transition-colors ${
                        dragOverIndex === item.idx
                          ? 'bg-[#2a2a2a] ring-1 ring-[#1DB954]'
                          : 'hover:bg-[#1f1f1f]'
                      }`}
                    >
                      <span
                        title="Drag to reorder"
                        className="text-[#727272] cursor-grab active:cursor-grabbing shrink-0"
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
                        <p className="text-sm font-medium text-white truncate">
                          {item.track.title}
                        </p>
                        <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                          {item.track.artist} · {formatDuration(item.track.duration)}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          disabled={pos === 0}
                          aria-label="Move up"
                          onClick={() => moveQueueItem(item.idx, upcomingEntries[pos - 1].idx)}
                          className="p-1 text-[#B3B3B3] hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={pos === upcomingEntries.length - 1}
                          aria-label="Move down"
                          onClick={() => moveQueueItem(item.idx, upcomingEntries[pos + 1].idx)}
                          className="p-1 text-[#B3B3B3] hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove from queue"
                          onClick={() => removeFromQueue(item.idx)}
                          className="p-1 text-[#B3B3B3] hover:text-red-400 cursor-pointer"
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
