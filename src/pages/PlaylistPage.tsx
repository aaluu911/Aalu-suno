import {
  Clock,
  Heart,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CoverArt } from '../components/CoverArt';
import { TrackList } from '../components/TrackList';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { Playlist, RouteView, Track } from '../types/music';
import { formatTotalDuration } from '../utils/format';

interface PlaylistPageProps {
  route:
    | { page: 'liked' }
    | { page: 'recent' }
    | { page: 'playlist'; id: string }
    | { page: 'album'; name: string }
    | { page: 'artist'; name: string };
  onNavigate: (route: RouteView) => void;
  onEditTrack: (track: Track) => void;
  onEditPlaylist: (playlist: Playlist) => void;
  onOpenUploadModal: () => void;
  onRequestCreatePlaylist: () => void;
}

export function PlaylistPage({
  route,
  onNavigate,
  onEditTrack,
  onEditPlaylist,
  onOpenUploadModal,
  onRequestCreatePlaylist,
}: PlaylistPageProps) {
  const { tracks, playlists, deletePlaylist, addTrackToPlaylist } = useLibrary();
  const { currentTrackId, isPlaying, playTrack, togglePlayPause, toggleShuffle, shuffle } =
    usePlayer();

  const [addSearch, setAddSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const viewData = useMemo(() => {
    if (route.page === 'liked') {
      const list = tracks
        .filter((t) => t.isLiked)
        .sort((a, b) => (b.likedAt ?? b.dateAdded) - (a.likedAt ?? a.dateAdded));
      return {
        kind: 'Playlist',
        title: 'Liked Songs',
        description: 'Tracks you hearted across your local library.',
        tracks: list,
        coverUrl: undefined,
        accent: '#3b2478',
        isLiked: true,
        isRecent: false,
        playlist: undefined as Playlist | undefined,
      };
    }

    if (route.page === 'recent') {
      const list = [...tracks].sort((a, b) => b.dateAdded - a.dateAdded);
      return {
        kind: 'Smart list',
        title: 'Recently Added',
        description: 'Every uploaded and demo track sorted newest first.',
        tracks: list,
        coverUrl: undefined,
        accent: '#164532',
        isLiked: false,
        isRecent: true,
        playlist: undefined as Playlist | undefined,
      };
    }

    if (route.page === 'album') {
      const list = tracks.filter((t) => t.album === route.name);
      const first = list[0];
      return {
        kind: 'Album',
        title: route.name,
        description: first ? `${first.artist}${first.year ? ` · ${first.year}` : ''}` : '',
        tracks: list,
        coverUrl: list.find((t) => t.coverArtUrl)?.coverArtUrl,
        accent: first?.accentColor || '#2c363f',
        isLiked: false,
        isRecent: false,
        playlist: undefined as Playlist | undefined,
      };
    }

    if (route.page === 'artist') {
      const list = tracks.filter((t) => t.artist === route.name);
      const first = list[0];
      const totalPlays = list.reduce((acc, t) => acc + t.playCount, 0);
      return {
        kind: 'Artist',
        title: route.name,
        description: `${totalPlays} total plays in your local library.`,
        tracks: list,
        coverUrl: list.find((t) => t.coverArtUrl)?.coverArtUrl,
        accent: first?.accentColor || '#2f343a',
        isLiked: false,
        isRecent: false,
        playlist: undefined as Playlist | undefined,
      };
    }

    const pl = playlists.find((p) => p.id === route.id);
    if (!pl) return null;
    const list = pl.trackIds
      .map((tid) => tracks.find((t) => t.id === tid))
      .filter((t): t is Track => Boolean(t));
    return {
      kind: 'Playlist',
      title: pl.name,
      description: pl.description,
      tracks: list,
      coverUrl: pl.coverArtUrl || list.find((t) => t.coverArtUrl)?.coverArtUrl,
      accent: pl.accentColor || list[0]?.accentColor || '#283630',
      isLiked: false,
      isRecent: false,
      playlist: pl,
    };
  }, [playlists, route, tracks]);

  const addCandidates = useMemo(() => {
    if (!viewData?.playlist) return [];
    const existingSet = new Set(viewData.playlist.trackIds);
    const q = addSearch.trim().toLowerCase();
    return tracks
      .filter((t) => !existingSet.has(t.id))
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [addSearch, tracks, viewData]);

  if (!viewData) {
    return (
      <div className="px-6 py-20 text-center space-y-3">
        <p className="text-xl font-bold text-white">Playlist not found</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="px-5 py-2 rounded-full bg-white text-black text-sm font-bold cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const totalSeconds = viewData.tracks.reduce((sum, t) => sum + (t.duration || 0), 0);
  const trackIds = viewData.tracks.map((t) => t.id);
  const isPlayingHere = Boolean(
    currentTrackId && trackIds.includes(currentTrackId) && isPlaying
  );

  const handlePlayAll = () => {
    if (trackIds.length === 0) return;
    if (currentTrackId && trackIds.includes(currentTrackId)) {
      void togglePlayPause();
    } else {
      void playTrack(trackIds[0], trackIds);
    }
  };

  const handleShufflePlay = () => {
    if (trackIds.length === 0) return;
    if (!shuffle) toggleShuffle();
    const randomId = trackIds[Math.floor(Math.random() * trackIds.length)];
    void playTrack(randomId, trackIds);
  };

  return (
    <div className="pb-14 sw-panel-enter">
      {/* Dynamic ambient gradient header */}
      <div
        style={{
          background: `linear-gradient(180deg, ${viewData.accent} 0%, rgba(18,18,18,0.85) 100%)`,
        }}
        className="px-4 md:px-6 pt-6 pb-8 flex flex-col sm:flex-row sm:items-end gap-5 md:gap-6"
      >
        {viewData.isLiked ? (
          <div className="w-40 h-40 md:w-52 md:h-52 rounded-lg bg-gradient-to-br from-[#450af5] to-[#c4efd9] shadow-[0_16px_40px_rgba(0,0,0,0.55)] flex items-center justify-center text-white shrink-0">
            <Heart size={64} fill="currentColor" strokeWidth={0} />
          </div>
        ) : viewData.isRecent ? (
          <div className="w-40 h-40 md:w-52 md:h-52 rounded-lg bg-gradient-to-br from-[#0d6f49] to-[#1a332a] shadow-[0_16px_40px_rgba(0,0,0,0.55)] flex items-center justify-center text-[#1DB954] shrink-0">
            <Clock size={64} strokeWidth={1.8} />
          </div>
        ) : (
          <CoverArt
            src={viewData.coverUrl}
            alt={viewData.title}
            rounded={route.page === 'artist' ? 'full' : 'lg'}
            className="w-40 h-40 md:w-52 md:h-52 shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
            iconSize={56}
          />
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs font-semibold text-white/90">{viewData.kind}</p>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.06] break-words">
            {viewData.title}
          </h1>
          {viewData.description && (
            <p className="text-sm text-white/75 max-w-2xl pt-1">
              {viewData.description}
            </p>
          )}
          <p className="text-xs font-medium text-white/85 pt-1 tabular-nums">
            {viewData.tracks.length} {viewData.tracks.length === 1 ? 'song' : 'songs'} ·{' '}
            {formatTotalDuration(totalSeconds)}
          </p>
        </div>
      </div>

      {/* Action bar */}
      <div className="px-4 md:px-6 py-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={trackIds.length === 0}
          onClick={handlePlayAll}
          aria-label={isPlayingHere ? 'Pause' : 'Play'}
          className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ed760] hover:scale-105 active:scale-95 disabled:opacity-40 text-black flex items-center justify-center shadow-xl transition-all cursor-pointer shrink-0"
        >
          {isPlayingHere ? (
            <Pause size={24} fill="currentColor" strokeWidth={0} />
          ) : (
            <Play size={24} fill="currentColor" strokeWidth={0} className="ml-0.5" />
          )}
        </button>

        <button
          type="button"
          disabled={trackIds.length === 0}
          onClick={handleShufflePlay}
          title="Shuffle play"
          aria-label="Shuffle play"
          className="w-10 h-10 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Shuffle size={20} />
        </button>

        {viewData.playlist && (
          <>
            <button
              type="button"
              onClick={() => onEditPlaylist(viewData.playlist!)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 text-xs font-semibold text-white hover:border-white transition-colors cursor-pointer"
            >
              <Pencil size={14} />
              <span>Edit details</span>
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = viewData.playlist!.id;
                    void deletePlaylist(id);
                    onNavigate({ page: 'home' });
                  }}
                  className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                >
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete playlist"
                title="Delete playlist"
                className="p-2.5 rounded-full text-[#B3B3B3] hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            )}
          </>
        )}
      </div>

      {/* Track table */}
      <div className="px-2 md:px-6">
        {viewData.tracks.length > 0 ? (
          <TrackList
            tracks={viewData.tracks}
            onNavigate={onNavigate}
            onEditTrack={onEditTrack}
            playlistId={viewData.playlist?.id}
            useLikedAtDate={viewData.isLiked}
            onRequestCreatePlaylist={onRequestCreatePlaylist}
          />
        ) : (
          <div className="px-4 py-12 text-center rounded-lg bg-[#181818]/60 space-y-3">
            <p className="text-base font-semibold text-white">No songs here yet</p>
            <p className="text-xs text-[#B3B3B3]">
              {viewData.isLiked
                ? 'Tap the heart icon on any song to save it here.'
                : 'Upload new audio files or add songs from your library below.'}
            </p>
            {viewData.isRecent && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold cursor-pointer"
              >
                Upload Music
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline add tracks picker for custom playlists */}
      {viewData.playlist && tracks.length > 0 && (
        <section className="px-4 md:px-6 mt-10 pt-6 border-t border-white/[0.08] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">
              Add songs to this playlist
            </h2>
            <div className="relative w-full sm:w-72">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#B3B3B3]"
              />
              <input
                type="text"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder="Search library songs..."
                className="w-full h-9 pl-9 pr-3 rounded-md bg-[#242424] text-sm text-white placeholder-[#727272] focus:outline-none focus:ring-1 focus:ring-[#1DB954]"
              />
            </div>
          </div>

          {addCandidates.length === 0 ? (
            <p className="text-xs text-[#727272] py-2">
              {addSearch
                ? 'No matching songs outside this playlist.'
                : 'All songs from your library are already in this playlist.'}
            </p>
          ) : (
            <div className="space-y-1">
              {addCandidates.map((track) => (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-white/[0.06] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CoverArt
                      src={track.coverArtUrl}
                      alt={track.title}
                      className="w-10 h-10"
                      iconSize={16}
                      rounded="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">
                        {track.artist} · {track.album}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void addTrackToPlaylist(viewData.playlist!.id, track.id)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-white/25 hover:border-white text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Plus size={13} />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
