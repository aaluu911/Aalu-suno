import { Disc3, Heart, Pause, Play, Upload } from 'lucide-react';
import { useMemo } from 'react';
import { CoverArt } from '../components/CoverArt';
import { MediaCard } from '../components/MediaCard';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { RouteView, Track } from '../types/music';
import { getGreeting } from '../utils/format';

interface HomePageProps {
  onNavigate: (route: RouteView) => void;
  onOpenUploadModal: () => void;
}

interface QuickTile {
  id: string;
  title: string;
  cover?: string;
  isLikedTile?: boolean;
  trackIds: string[];
  route: RouteView;
}

export function HomePage({ onNavigate, onOpenUploadModal }: HomePageProps) {
  const { tracks, playlists, history, restoreDemoLibrary } = useLibrary();
  const { currentTrackId, isPlaying, playTrack, togglePlayPause } = usePlayer();

  const greeting = useMemo(() => getGreeting(), []);

  const likedTracks = useMemo(() => tracks.filter((t) => t.isLiked), [tracks]);

  const quickTiles = useMemo<QuickTile[]>(() => {
    const tiles: QuickTile[] = [];
    if (likedTracks.length > 0) {
      tiles.push({
        id: 'liked',
        title: 'Liked Songs',
        isLikedTile: true,
        trackIds: likedTracks.map((t) => t.id),
        route: { page: 'liked' },
      });
    }
    for (const pl of playlists) {
      if (tiles.length >= 6) break;
      const firstTrack = tracks.find((t) => t.id === pl.trackIds[0]);
      tiles.push({
        id: pl.id,
        title: pl.name,
        cover: pl.coverArtUrl || firstTrack?.coverArtUrl,
        trackIds: pl.trackIds,
        route: { page: 'playlist', id: pl.id },
      });
    }
    const albumNames = new Set<string>();
    for (const t of tracks) {
      if (tiles.length >= 6) break;
      if (albumNames.has(t.album)) continue;
      albumNames.add(t.album);
      const albumTracks = tracks.filter((item) => item.album === t.album);
      tiles.push({
        id: `alb_${t.album}`,
        title: t.album,
        cover: t.coverArtUrl,
        trackIds: albumTracks.map((item) => item.id),
        route: { page: 'album', name: t.album },
      });
    }
    return tiles.slice(0, 6);
  }, [likedTracks, playlists, tracks]);

  const recentlyUploaded = useMemo(
    () => [...tracks].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 10),
    [tracks]
  );

  const recentlyPlayed = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const entry of history) {
      if (seen.has(entry.trackId)) continue;
      const match = tracks.find((t) => t.id === entry.trackId);
      if (match) {
        seen.add(entry.trackId);
        list.push(match);
      }
      if (list.length >= 10) break;
    }
    if (list.length === 0) {
      return [...tracks]
        .filter((t) => Boolean(t.lastPlayed))
        .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
        .slice(0, 10);
    }
    return list;
  }, [history, tracks]);

  const mostPlayed = useMemo(
    () =>
      [...tracks]
        .filter((t) => t.playCount > 0)
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, 10),
    [tracks]
  );

  const madeForYou = useMemo(() => {
    const byGenre = new Map<string, Track[]>();
    for (const t of tracks) {
      const key = t.genre || 'Other';
      const arr = byGenre.get(key) ?? [];
      arr.push(t);
      byGenre.set(key, arr);
    }
    return Array.from(byGenre.entries()).map(([genre, items]) => ({
      genre,
      tracks: items,
      cover: items.find((i) => i.coverArtUrl)?.coverArtUrl,
    }));
  }, [tracks]);

  const handlePlayCollection = (trackIds: string[]) => {
    if (trackIds.length === 0) return;
    if (currentTrackId && trackIds.includes(currentTrackId)) {
      void togglePlayPause();
    } else {
      void playTrack(trackIds[0], trackIds);
    }
  };

  const handlePlaySingle = (track: Track, list: Track[]) => {
    if (currentTrackId === track.id) {
      void togglePlayPause();
    } else {
      void playTrack(
        track.id,
        list.map((t) => t.id)
      );
    }
  };

  if (tracks.length === 0) {
    return (
      <div className="px-4 md:px-6 py-16 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-full bg-[#1f1f1f] text-[#1DB954] flex items-center justify-center mb-5">
          <Upload size={28} />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">
          {greeting}
        </h1>
        <p className="text-sm text-[#B3B3B3] mt-3 leading-relaxed">
          Your local music library is empty. Upload MP3, WAV, OGG, M4A, or FLAC files to start listening immediately—everything stays stored privately on this device.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="px-6 py-3 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-sm font-bold transition-colors cursor-pointer"
          >
            Upload Your First Song
          </button>
          <button
            type="button"
            onClick={() => void restoreDemoLibrary()}
            className="px-6 py-3 rounded-full bg-[#242424] hover:bg-[#2f2f2f] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Disc3 size={15} className="text-[#1DB954]" />
            <span>Load Demo Tracks</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-6 pt-2 pb-12 space-y-9 sw-panel-enter">
      {/* Greeting + Quick Access 6-tile grid */}
      <section className="space-y-4">
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
          {greeting}
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickTiles.map((tile) => {
            const isActiveHere = Boolean(
              currentTrackId && tile.trackIds.includes(currentTrackId)
            );
            const isPlayingHere = isActiveHere && isPlaying;

            return (
              <div
                key={tile.id}
                role="button"
                tabIndex={0}
                onClick={() => onNavigate(tile.route)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate(tile.route);
                  }
                }}
                className="group flex items-center gap-4 h-16 md:h-[72px] rounded-md bg-white/[0.07] hover:bg-white/[0.15] overflow-hidden pr-3 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954]"
              >
                {tile.isLikedTile ? (
                  <div className="w-16 md:w-[72px] h-full bg-gradient-to-br from-[#450af5] to-[#c4efd9] flex items-center justify-center text-white shrink-0">
                    <Heart size={24} fill="currentColor" strokeWidth={0} />
                  </div>
                ) : (
                  <CoverArt
                    src={tile.cover}
                    alt={tile.title}
                    rounded="none"
                    className="w-16 md:w-[72px] h-full"
                    iconSize={22}
                  />
                )}

                <span
                  className={`text-sm font-bold truncate flex-1 ${
                    isActiveHere ? 'text-[#1DB954]' : 'text-white'
                  }`}
                >
                  {tile.title}
                </span>

                <button
                  type="button"
                  aria-label={isPlayingHere ? `Pause ${tile.title}` : `Play ${tile.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayCollection(tile.trackIds);
                  }}
                  className={`w-10 h-10 rounded-full bg-[#1DB954] hover:bg-[#1ed760] hover:scale-105 text-black flex items-center justify-center shadow-lg transition-all duration-200 cursor-pointer shrink-0 ${
                    isPlayingHere
                      ? 'opacity-100'
                      : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                >
                  {isPlayingHere ? (
                    <Pause size={18} fill="currentColor" strokeWidth={0} />
                  ) : (
                    <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Uploaded */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Recently Uploaded
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'recent' })}
            className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline cursor-pointer whitespace-nowrap"
          >
            Show all
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {recentlyUploaded.slice(0, 6).map((track) => (
            <MediaCard
              key={track.id}
              title={track.title}
              subtitle={track.artist}
              coverSrc={track.coverArtUrl}
              isActive={currentTrackId === track.id}
              isPlaying={currentTrackId === track.id && isPlaying}
              onClick={() => onNavigate({ page: 'album', name: track.album })}
              onPlayClick={() => handlePlaySingle(track, recentlyUploaded)}
            />
          ))}
        </div>
      </section>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Recently Played
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {recentlyPlayed.slice(0, 6).map((track) => (
              <MediaCard
                key={track.id}
                title={track.title}
                subtitle={`${track.artist} · ${track.album}`}
                coverSrc={track.coverArtUrl}
                isActive={currentTrackId === track.id}
                isPlaying={currentTrackId === track.id && isPlaying}
                onClick={() => onNavigate({ page: 'album', name: track.album })}
                onPlayClick={() => handlePlaySingle(track, recentlyPlayed)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Most Played */}
      {mostPlayed.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Most Played
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {mostPlayed.slice(0, 6).map((track) => (
              <MediaCard
                key={track.id}
                title={track.title}
                subtitle={`${track.artist} · ${track.playCount} plays`}
                coverSrc={track.coverArtUrl}
                isActive={currentTrackId === track.id}
                isPlaying={currentTrackId === track.id && isPlaying}
                onClick={() => onNavigate({ page: 'album', name: track.album })}
                onPlayClick={() => handlePlaySingle(track, mostPlayed)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Made For You (auto-grouped by genre) */}
      {madeForYou.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Made For You
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {madeForYou.slice(0, 6).map((mix) => {
              const ids = mix.tracks.map((t) => t.id);
              const active = Boolean(currentTrackId && ids.includes(currentTrackId));
              return (
                <MediaCard
                  key={mix.genre}
                  title={`${mix.genre} Mix`}
                  subtitle={`${mix.tracks.length} ${
                    mix.tracks.length === 1 ? 'track' : 'tracks'
                  } in your library`}
                  coverSrc={mix.cover}
                  isActive={active}
                  isPlaying={active && isPlaying}
                  onClick={() => onNavigate({ page: 'search', initialGenre: mix.genre })}
                  onPlayClick={() => handlePlayCollection(ids)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
