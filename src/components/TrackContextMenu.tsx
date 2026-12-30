import {
  ChevronRight,
  Heart,
  ListEnd,
  ListPlus,
  ListStart,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';

interface TrackContextMenuProps {
  track: Track;
  position: { x: number; y: number };
  onClose: () => void;
  onEditTrack: (track: Track) => void;
  playlistId?: string;
  onRequestCreatePlaylist?: () => void;
}

export function TrackContextMenu({
  track,
  position,
  onClose,
  onEditTrack,
  playlistId,
  onRequestCreatePlaylist,
}: TrackContextMenuProps) {
  const { playlists, toggleLike, addTrackToPlaylist, removeTrackFromPlaylist, deleteTrack } =
    useLibrary();
  const { addToQueue, playNextInQueue, handleTrackDeleted } = usePlayer();

  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const menuWidth = 228;
  const menuHeight = 320;
  const left = Math.max(8, Math.min(position.x, window.innerWidth - menuWidth - 12));
  const top = Math.max(8, Math.min(position.y, window.innerHeight - menuHeight - 16));

  return (
    <div
      ref={menuRef}
      style={{ left, top }}
      className="fixed z-[100] w-[228px] rounded-md bg-[#282828] border border-white/10 shadow-[0_16px_32px_rgba(0,0,0,0.6)] py-1 text-sm text-[#eaeaea] sw-panel-enter"
    >
      {/* Add to playlist submenu trigger */}
      <div
        className="relative"
        onMouseEnter={() => setShowPlaylistMenu(true)}
        onMouseLeave={() => setShowPlaylistMenu(false)}
      >
        <button
          type="button"
          onClick={() => setShowPlaylistMenu((prev) => !prev)}
          className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <ListPlus size={16} className="text-[#B3B3B3]" />
            <span>Add to playlist</span>
          </span>
          <ChevronRight size={14} className="text-[#B3B3B3]" />
        </button>

        {showPlaylistMenu && (
          <div
            className={`absolute top-0 w-52 rounded-md bg-[#282828] border border-white/10 shadow-2xl py-1 ${
              left + menuWidth + 216 > window.innerWidth ? 'right-full mr-1' : 'left-full ml-1'
            }`}
          >
            {onRequestCreatePlaylist && (
              <button
                type="button"
                onClick={() => {
                  onRequestCreatePlaylist();
                  onClose();
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-[#1DB954] hover:bg-white/10 transition-colors cursor-pointer border-b border-white/10"
              >
                + New playlist
              </button>
            )}
            <div className="max-h-52 overflow-y-auto sw-scroll">
              {playlists.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#B3B3B3]">No playlists yet</p>
              ) : (
                playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      void addTrackToPlaylist(pl.id, track.id);
                      onClose();
                    }}
                    className="w-full px-3 py-2 text-left text-xs truncate hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {pl.name}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {playlistId && (
        <button
          type="button"
          onClick={() => {
            void removeTrackFromPlaylist(playlistId, track.id);
            onClose();
          }}
          className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Trash2 size={16} className="text-[#B3B3B3]" />
          <span>Remove from playlist</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          void toggleLike(track.id);
          onClose();
        }}
        className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Heart
          size={16}
          className={track.isLiked ? 'text-[#1DB954]' : 'text-[#B3B3B3]'}
          fill={track.isLiked ? 'currentColor' : 'none'}
        />
        <span>{track.isLiked ? 'Remove from Liked' : 'Save to Liked Songs'}</span>
      </button>

      <div className="my-1 border-t border-white/10" />

      <button
        type="button"
        onClick={() => {
          playNextInQueue(track.id);
          onClose();
        }}
        className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
      >
        <ListStart size={16} className="text-[#B3B3B3]" />
        <span>Play next</span>
      </button>

      <button
        type="button"
        onClick={() => {
          addToQueue(track.id);
          onClose();
        }}
        className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
      >
        <ListEnd size={16} className="text-[#B3B3B3]" />
        <span>Add to queue</span>
      </button>

      <div className="my-1 border-t border-white/10" />

      <button
        type="button"
        onClick={() => {
          onEditTrack(track);
          onClose();
        }}
        className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Pencil size={16} className="text-[#B3B3B3]" />
        <span>Edit details</span>
      </button>

      {confirmDelete ? (
        <button
          type="button"
          onClick={() => {
            handleTrackDeleted(track.id);
            void deleteTrack(track.id);
            onClose();
          }}
          className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-red-600/25 text-red-300 hover:bg-red-600/40 font-semibold transition-colors cursor-pointer"
        >
          <Trash2 size={16} />
          <span>Confirm delete song</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full px-3 py-2.5 flex items-center gap-2.5 text-red-300 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Trash2 size={16} />
          <span>Delete song</span>
        </button>
      )}
    </div>
  );
}
