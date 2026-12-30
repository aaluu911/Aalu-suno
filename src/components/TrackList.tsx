import {
  ArrowDown,
  ArrowUp,
  Clock,
  Heart,
  MoreHorizontal,
  Pause,
  Play,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { RouteView, SortDirection, SortField, Track } from '../types/music';
import { formatDuration, formatRelativeDate } from '../utils/format';
import { CoverArt } from './CoverArt';
import { EqualizerBars } from './EqualizerBars';
import { TrackContextMenu } from './TrackContextMenu';

interface TrackListProps {
  tracks: Track[];
  onNavigate: (route: RouteView) => void;
  onEditTrack: (track: Track) => void;
  playlistId?: string;
  showAlbumColumn?: boolean;
  showDateColumn?: boolean;
  useLikedAtDate?: boolean;
  onRequestCreatePlaylist?: () => void;
}

export function TrackList({
  tracks,
  onNavigate,
  onEditTrack,
  playlistId,
  showAlbumColumn = true,
  showDateColumn = true,
  useLikedAtDate = false,
  onRequestCreatePlaylist,
}: TrackListProps) {
  const { toggleLike } = useLibrary();
  const { currentTrackId, isPlaying, playTrack, togglePlayPause } = usePlayer();

  const [sortField, setSortField] = useState<SortField>('index');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [menuState, setMenuState] = useState<{
    track: Track;
    x: number;
    y: number;
  } | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'dateAdded' ? 'desc' : 'asc');
    }
  };

  const sortedTracks = useMemo(() => {
    if (sortField === 'index') {
      return sortDirection === 'asc' ? tracks : [...tracks].reverse();
    }
    const copy = [...tracks];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') {
        cmp = a.title.localeCompare(b.title);
      } else if (sortField === 'album') {
        cmp = a.album.localeCompare(b.album);
      } else if (sortField === 'dateAdded') {
        const dA = useLikedAtDate ? a.likedAt ?? a.dateAdded : a.dateAdded;
        const dB = useLikedAtDate ? b.likedAt ?? b.dateAdded : b.dateAdded;
        cmp = dA - dB;
      } else if (sortField === 'duration') {
        cmp = a.duration - b.duration;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [tracks, sortField, sortDirection, useLikedAtDate]);

  const queueIds = useMemo(() => sortedTracks.map((t) => t.id), [sortedTracks]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} className="text-[#1DB954] shrink-0" />
    ) : (
      <ArrowDown size={13} className="text-[#1DB954] shrink-0" />
    );
  };

  const handleRowPlay = (track: Track) => {
    if (currentTrackId === track.id) {
      void togglePlayPause();
    } else {
      void playTrack(track.id, queueIds);
    }
  };

  const gridColsClass =
    showAlbumColumn && showDateColumn
      ? 'grid-cols-[32px_minmax(0,1fr)_auto] sm:grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_110px_86px]'
      : showAlbumColumn
      ? 'grid-cols-[32px_minmax(0,1fr)_auto] sm:grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_86px]'
      : 'grid-cols-[32px_minmax(0,1fr)_auto] sm:grid-cols-[36px_minmax(0,1fr)_86px]';

  const headerColsClass =
    showAlbumColumn && showDateColumn
      ? 'grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_110px_86px]'
      : showAlbumColumn
      ? 'grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_86px]'
      : 'grid-cols-[36px_minmax(0,1fr)_86px]';

  return (
    <div className="w-full">
      {/* Header row */}
      <div
        className={`hidden sm:grid ${headerColsClass} items-center gap-3 px-4 py-2 text-xs font-medium text-[#B3B3B3] border-b border-white/[0.08] mb-2 select-none`}
      >
        <button
          type="button"
          onClick={() => handleSort('index')}
          className="text-center hover:text-white transition-colors cursor-pointer"
        >
          #
        </button>
        <button
          type="button"
          onClick={() => handleSort('title')}
          className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer text-left"
        >
          <span>Title</span>
          {renderSortIcon('title')}
        </button>
        {showAlbumColumn && (
          <button
            type="button"
            onClick={() => handleSort('album')}
            className="hidden md:flex items-center gap-1 hover:text-white transition-colors cursor-pointer text-left"
          >
            <span>Album</span>
            {renderSortIcon('album')}
          </button>
        )}
        {showDateColumn && (
          <button
            type="button"
            onClick={() => handleSort('dateAdded')}
            className="hidden lg:flex items-center gap-1 hover:text-white transition-colors cursor-pointer text-left"
          >
            <span>Date added</span>
            {renderSortIcon('dateAdded')}
          </button>
        )}
        <div className="flex items-center justify-end pr-6">
          <button
            type="button"
            onClick={() => handleSort('duration')}
            aria-label="Sort by duration"
            className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
          >
            {renderSortIcon('duration')}
            <Clock size={15} />
          </button>
        </div>
      </div>

      {/* Track rows */}
      <div className="space-y-0.5">
        {sortedTracks.map((track, idx) => {
          const isCurrent = currentTrackId === track.id;
          const isTrackPlaying = isCurrent && isPlaying;
          const dateTs = useLikedAtDate ? track.likedAt ?? track.dateAdded : track.dateAdded;

          return (
            <div
              key={track.id}
              onDoubleClick={() => handleRowPlay(track)}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenuState({ track, x: e.clientX, y: e.clientY });
              }}
              className={`group grid ${gridColsClass} items-center gap-3 px-2 sm:px-4 h-14 rounded-md transition-colors ${
                isCurrent ? 'bg-white/[0.08]' : 'hover:bg-white/[0.07]'
              }`}
            >
              {/* Index / equalizer / hover play */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleRowPlay(track)}
                  aria-label={isTrackPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                  className="w-7 h-7 flex items-center justify-center cursor-pointer text-[#B3B3B3] hover:text-white"
                >
                  <span className="group-hover:hidden flex items-center justify-center">
                    {isCurrent ? (
                      <EqualizerBars active={isTrackPlaying} />
                    ) : (
                      <span className="text-sm font-mono tabular-nums text-[#B3B3B3]">
                        {idx + 1}
                      </span>
                    )}
                  </span>
                  <span className="hidden group-hover:flex items-center justify-center text-white">
                    {isTrackPlaying ? (
                      <Pause size={15} fill="currentColor" strokeWidth={0} />
                    ) : (
                      <Play size={15} fill="currentColor" strokeWidth={0} className="ml-0.5" />
                    )}
                  </span>
                </button>
              </div>

              {/* Artwork + Title + Artist */}
              <div className="flex items-center gap-3 min-w-0">
                <CoverArt
                  src={track.coverArtUrl}
                  alt={track.title}
                  className="w-10 h-10"
                  iconSize={16}
                  rounded="sm"
                />
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => handleRowPlay(track)}
                    className={`block text-sm font-medium truncate max-w-full text-left cursor-pointer ${
                      isCurrent ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'artist', name: track.artist })}
                    className="block text-xs text-[#B3B3B3] hover:text-white hover:underline truncate max-w-full text-left cursor-pointer"
                  >
                    {track.artist}
                  </button>
                </div>
              </div>

              {/* Album */}
              {showAlbumColumn && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'album', name: track.album })}
                  className="hidden md:block text-sm text-[#B3B3B3] hover:text-white hover:underline truncate text-left cursor-pointer"
                >
                  {track.album}
                </button>
              )}

              {/* Date added */}
              {showDateColumn && (
                <span className="hidden lg:block text-xs text-[#B3B3B3] truncate tabular-nums">
                  {formatRelativeDate(dateTs)}
                </span>
              )}

              {/* Heart + Duration + Context Menu */}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  aria-label={track.isLiked ? 'Unlike song' : 'Like song'}
                  onClick={() => void toggleLike(track.id)}
                  className={`p-1 transition-opacity cursor-pointer ${
                    track.isLiked
                      ? 'text-[#1DB954] opacity-100'
                      : 'text-[#B3B3B3] hover:text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                >
                  <Heart
                    size={15}
                    fill={track.isLiked ? 'currentColor' : 'none'}
                    strokeWidth={2}
                  />
                </button>

                <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#B3B3B3] w-10 text-right">
                  {formatDuration(track.duration)}
                </span>

                <button
                  type="button"
                  aria-label={`More options for ${track.title}`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setMenuState({
                      track,
                      x: rect.right - 220,
                      y: rect.bottom + 4,
                    });
                  }}
                  className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white opacity-70 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                >
                  <MoreHorizontal size={17} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {menuState && (
        <TrackContextMenu
          track={menuState.track}
          position={{ x: menuState.x, y: menuState.y }}
          onClose={() => setMenuState(null)}
          onEditTrack={onEditTrack}
          playlistId={playlistId}
          onRequestCreatePlaylist={onRequestCreatePlaylist}
        />
      )}
    </div>
  );
}
