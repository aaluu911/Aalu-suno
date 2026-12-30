import {
  Clock,
  Download,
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
  const { tracks, playlists, deletePlaylist, addTrackToPlaylist, downloadTracks } = useLibrary();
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
        description: 'Tracks you hearted across your uploaded library.',
        tracks: list,
        coverUrl: undefined,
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
        description: 'Every song you uploaded, sorted newest first.',
        tracks: list,
        coverUrl: undefined,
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
        isLiked: false,
        isRecent: false,
        playlist: undefined as Playlist | undefined,
      };
    }

    if (route.page === 'artist') {
      const list = tracks.filter((t) => t.artist === route.name);
      const totalPlays = list.reduce((acc, t) => acc + t.playCount, 0);
      return {
        kind: 'Artist',
        title: route.name,
        description: `${totalPlays} total plays in your local library.`,
        tracks: list,
        coverUrl: list.find((t) => t.coverArtUrl)?.coverArtUrl,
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
        <p className="text-xl font-bold" style={{ color: 'var(--sw-text)' }}>
          Playlist not found
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          style={{
            background: 'var(--sw-cta-bg)',
            color: 'var(--sw-cta-text)',
          }}
          className="px-5 py-2 rounded-full text-sm font-bold cursor-pointer"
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
      {/* Themed ambient gradient header */}
      <div
        style={{ background: 'var(--sw-header-gradient)' }}
        className="px-4 md:px-6 pt-6 pb-8 flex flex-col sm:flex-row sm:items-end gap-5 md:gap-6"
      >
        {viewData.isLiked ? (
          <div className="w-40 h-40 md:w-52 md:h-52 rounded-lg bg-gradient-to-br from-[#450af5] to-[#c4efd9] shadow-[0_16px_40px_rgba(0,0,0,0.35)] flex items-center justify-center text-white shrink-0">
            <Heart size={64} fill="currentColor" strokeWidth={0} />
          </div>
        ) : viewData.isRecent ? (
          <div
            className="w-40 h-40 md:w-52 md:h-52 rounded-lg shadow-[0_16px_40px_rgba(0,0,0,0.28)] flex items-center justify-center shrink-0"
            style={{
              background: 'var(--sw-accent-soft)',
              color: 'var(--sw-accent)',
              border: '1px solid var(--sw-border)',
            }}
          >
            <Clock size={64} strokeWidth={1.8} />
          </div>
        ) : (
          <CoverArt
            src={viewData.coverUrl}
            alt={viewData.title}
            rounded={route.page === 'artist' ? 'full' : 'lg'}
            className="w-40 h-40 md:w-52 md:h-52 shadow-[0_16px_40px_rgba(0,0,0,0.32)]"
            iconSize={56}
          />
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <p
            className="text-xs font-semibold"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {viewData.kind}
          </p>
          <h1
            className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.06] break-words"
            style={{ color: 'var(--sw-text)' }}
          >
            {viewData.title}
          </h1>
          {viewData.description && (
            <p
              className="text-sm max-w-2xl pt-1"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              {viewData.description}
            </p>
          )}
          <p
            className="text-xs font-medium pt-1 tabular-nums"
            style={{ color: 'var(--sw-text)' }}
          >
            {viewData.tracks.length} {viewData.tracks.length === 1 ? 'song' : 'songs'} ·{' '}
            {formatTotalDuration(totalSeconds)}
          </p>
        </div>
      </div>

      {/* Action bar */}
      <div className="px-4 md:px-6 py-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={trackIds.length === 0}
          onClick={handlePlayAll}
          aria-label={isPlayingHere ? 'Pause' : 'Play'}
          style={{
            background: 'var(--sw-accent)',
            color: 'var(--sw-accent-contrast)',
          }}
          className="w-14 h-14 rounded-full hover:scale-105 active:scale-95 disabled:opacity-40 flex items-center justify-center shadow-xl transition-all cursor-pointer shrink-0"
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
          style={{ color: 'var(--sw-text-secondary)' }}
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle)] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Shuffle size={20} />
        </button>

        {viewData.tracks.length > 0 && (
          <button
            type="button"
            onClick={() => void downloadTracks(viewData.tracks, viewData.title)}
            title="Download all songs in this view"
            style={{
              border: '1px solid var(--sw-border-strong)',
              color: 'var(--sw-text)',
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
          >
            <Download size={14} style={{ color: 'var(--sw-accent)' }} />
            <span>Download All</span>
          </button>
        )}

        {viewData.playlist && (
          <>
            <button
              type="button"
              onClick={() => onEditPlaylist(viewData.playlist!)}
              style={{
                border: '1px solid var(--sw-border-strong)',
                color: 'var(--sw-text)',
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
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
                  style={{ color: 'var(--sw-text-secondary)' }}
                  className="px-3 py-2 text-xs cursor-pointer"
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
                style={{ color: 'var(--sw-text-secondary)' }}
                className="p-2.5 rounded-full hover:text-red-400 hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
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
          <div className="sw-elevated px-4 py-12 text-center rounded-lg space-y-3 mx-2 md:mx-0">
            <p
              className="text-base font-semibold"
              style={{ color: 'var(--sw-text)' }}
            >
              No songs here yet
            </p>
            <p
              className="text-xs"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              {viewData.isLiked
                ? 'Heart any uploaded song to save it to Liked Songs.'
                : 'Upload your own audio files or add songs from your library below.'}
            </p>
            {(viewData.isRecent || tracks.length === 0) && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                style={{
                  background: 'var(--sw-accent)',
                  color: 'var(--sw-accent-contrast)',
                }}
                className="px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer"
              >
                Upload Your First Song
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline add tracks picker for custom playlists */}
      {viewData.playlist && tracks.length > 0 && (
        <section
          className="px-4 md:px-6 mt-10 pt-6 space-y-4"
          style={{ borderTop: '1px solid var(--sw-border)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2
              className="text-lg font-bold"
              style={{ color: 'var(--sw-text)' }}
            >
              Add songs to this playlist
            </h2>
            <div className="relative w-full sm:w-72">
              <Search
                size={15}
                style={{ color: 'var(--sw-text-muted)' }}
                className="absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder="Search library songs..."
                className="sw-input w-full h-9 pl-9 pr-3 rounded-md text-sm"
              />
            </div>
          </div>

          {addCandidates.length === 0 ? (
            <p
              className="text-xs py-2"
              style={{ color: 'var(--sw-text-muted)' }}
            >
              {addSearch
                ? 'No matching songs outside this playlist.'
                : 'All uploaded songs are already in this playlist.'}
            </p>
          ) : (
            <div className="space-y-1">
              {addCandidates.map((track) => (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-[var(--sw-surface-subtle)] transition-colors"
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
                      <p
                        className="text-sm font-medium truncate"
                        style={{ color: 'var(--sw-text)' }}
                      >
                        {track.title}
                      </p>
                      <p
                        className="text-xs truncate"
                        style={{ color: 'var(--sw-text-secondary)' }}
                      >
                        {track.artist} · {track.album}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void addTrackToPlaylist(viewData.playlist!.id, track.id)
                    }
                    style={{
                      border: '1px solid var(--sw-border-strong)',
                      color: 'var(--sw-text)',
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer shrink-0"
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
