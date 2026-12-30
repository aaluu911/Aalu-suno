import { Pause, Play, Search as SearchIcon, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CoverArt } from '../components/CoverArt';
import { MediaCard } from '../components/MediaCard';
import { TrackList } from '../components/TrackList';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { RouteView, SearchFilter, Track } from '../types/music';
import { GENRE_CATEGORIES } from '../utils/genres';

interface SearchPageProps {
  query: string;
  onQueryChange: (q: string) => void;
  onNavigate: (route: RouteView) => void;
  onEditTrack: (track: Track) => void;
  onOpenUploadModal: () => void;
}

const SEARCH_TABS: Array<{ value: SearchFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'songs', label: 'Songs' },
  { value: 'artists', label: 'Artists' },
  { value: 'albums', label: 'Albums' },
  { value: 'playlists', label: 'Playlists' },
];

export function SearchPage({
  query,
  onQueryChange,
  onNavigate,
  onEditTrack,
  onOpenUploadModal,
}: SearchPageProps) {
  const { tracks, playlists } = useLibrary();
  const { currentTrackId, isPlaying, playTrack, togglePlayPause } = usePlayer();

  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [activeTab, setActiveTab] = useState<SearchFilter>('all');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim().toLowerCase());
    }, 160);
    return () => window.clearTimeout(timer);
  }, [query]);

  const results = useMemo(() => {
    if (!debouncedQuery) {
      return {
        songs: [] as Track[],
        artists: [] as Array<{ name: string; count: number; cover?: string; trackIds: string[] }>,
        albums: [] as Array<{
          name: string;
          artist: string;
          cover?: string;
          trackIds: string[];
        }>,
        playlists: playlists.slice(0, 0),
      };
    }

    const q = debouncedQuery;
    const songs = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
    );

    const artistMap = new Map<
      string,
      { name: string; count: number; cover?: string; trackIds: string[] }
    >();
    for (const t of tracks) {
      if (t.artist.toLowerCase().includes(q) || t.genre.toLowerCase().includes(q)) {
        const existing = artistMap.get(t.artist);
        if (existing) {
          existing.count += 1;
          existing.trackIds.push(t.id);
          if (!existing.cover && t.coverArtUrl) existing.cover = t.coverArtUrl;
        } else {
          artistMap.set(t.artist, {
            name: t.artist,
            count: 1,
            cover: t.coverArtUrl,
            trackIds: [t.id],
          });
        }
      }
    }

    const albumMap = new Map<
      string,
      { name: string; artist: string; cover?: string; trackIds: string[] }
    >();
    for (const t of tracks) {
      if (
        t.album.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      ) {
        const existing = albumMap.get(t.album);
        if (existing) {
          existing.trackIds.push(t.id);
          if (!existing.cover && t.coverArtUrl) existing.cover = t.coverArtUrl;
        } else {
          albumMap.set(t.album, {
            name: t.album,
            artist: t.artist,
            cover: t.coverArtUrl,
            trackIds: [t.id],
          });
        }
      }
    }

    const matchedPlaylists = playlists.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );

    return {
      songs,
      artists: Array.from(artistMap.values()),
      albums: Array.from(albumMap.values()),
      playlists: matchedPlaylists,
    };
  }, [debouncedQuery, playlists, tracks]);

  if (tracks.length === 0 && playlists.length === 0) {
    return (
      <div className="px-4 md:px-6 py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto sw-panel-enter">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
          style={{
            background: 'var(--sw-accent-soft)',
            color: 'var(--sw-accent)',
          }}
        >
          <SearchIcon size={24} />
        </div>
        <h1
          className="text-2xl font-bold"
          style={{ color: 'var(--sw-text)' }}
        >
          Nothing to search yet
        </h1>
        <p
          className="text-sm mt-2 leading-relaxed"
          style={{ color: 'var(--sw-text-secondary)' }}
        >
          Upload your own music files first and they will be instantly searchable by title, artist, album, genre, and playlist.
        </p>
        <button
          type="button"
          onClick={onOpenUploadModal}
          style={{
            background: 'var(--sw-accent)',
            color: 'var(--sw-accent-contrast)',
          }}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold hover:scale-[1.03] transition-transform cursor-pointer"
        >
          <Upload size={16} />
          <span>Upload Your First Song</span>
        </button>
      </div>
    );
  }

  const hasQuery = debouncedQuery.length > 0;
  const totalResults =
    results.songs.length +
    results.artists.length +
    results.albums.length +
    results.playlists.length;

  const topSong = results.songs[0];

  if (!hasQuery) {
    return (
      <div className="px-4 md:px-6 pt-3 pb-12 space-y-5 sw-panel-enter">
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{ color: 'var(--sw-text)' }}
        >
          Browse genres
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {GENRE_CATEGORIES.map((genre) => {
            const genreCount = tracks.filter(
              (t) => t.genre.toLowerCase() === genre.name.toLowerCase()
            ).length;

            return (
              <button
                key={genre.name}
                type="button"
                onClick={() => onQueryChange(genre.name)}
                style={{ backgroundColor: genre.color }}
                className="relative h-32 md:h-40 rounded-lg p-4 text-left overflow-hidden hover:brightness-110 transition-all duration-200 cursor-pointer"
              >
                <span className="text-lg md:text-xl font-bold text-white block">
                  {genre.name}
                </span>
                {genreCount > 0 && (
                  <span className="text-xs text-white/85 mt-1 block tabular-nums">
                    {genreCount} {genreCount === 1 ? 'song' : 'songs'}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: genre.accent }}
                  className="absolute -right-4 -bottom-4 w-20 h-20 rounded-md rotate-[24deg] shadow-xl opacity-80"
                />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-6 pt-2 pb-12 space-y-6 sw-panel-enter">
      {/* Filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto sw-scroll-hidden pb-1">
        {SEARCH_TABS.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              style={{
                background: active ? 'var(--sw-cta-bg)' : 'var(--sw-surface-subtle)',
                color: active ? 'var(--sw-cta-text)' : 'var(--sw-text)',
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {totalResults === 0 ? (
        <div className="py-20 text-center space-y-2">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
            style={{
              background: 'var(--sw-surface-subtle)',
              color: 'var(--sw-text-muted)',
            }}
          >
            <SearchIcon size={22} />
          </div>
          <p
            className="text-lg font-bold"
            style={{ color: 'var(--sw-text)' }}
          >
            No results found for &ldquo;{query}&rdquo;
          </p>
          <p
            className="text-sm"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            Check spelling or try searching by title, artist, album, genre, or playlist name.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {activeTab === 'all' && results.songs.length > 0 && topSong && (
            <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
              <div className="space-y-3">
                <h2
                  className="text-lg font-bold"
                  style={{ color: 'var(--sw-text)' }}
                >
                  Top result
                </h2>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (currentTrackId === topSong.id) {
                      void togglePlayPause();
                    } else {
                      void playTrack(
                        topSong.id,
                        results.songs.map((t) => t.id)
                      );
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void playTrack(
                        topSong.id,
                        results.songs.map((t) => t.id)
                      );
                    }
                  }}
                  className="sw-elevated sw-elevated-hover group relative p-5 rounded-lg transition-colors cursor-pointer space-y-4"
                >
                  <CoverArt
                    src={topSong.coverArtUrl}
                    alt={topSong.title}
                    className="w-24 h-24 shadow-xl"
                    iconSize={32}
                  />
                  <div>
                    <p
                      className="text-2xl font-bold truncate"
                      style={{ color: 'var(--sw-text)' }}
                    >
                      {topSong.title}
                    </p>
                    <p
                      className="text-sm mt-1"
                      style={{ color: 'var(--sw-text-secondary)' }}
                    >
                      Song · <span style={{ color: 'var(--sw-text)' }}>{topSong.artist}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={
                      currentTrackId === topSong.id && isPlaying
                        ? `Pause ${topSong.title}`
                        : `Play ${topSong.title}`
                    }
                    style={{
                      background: 'var(--sw-accent)',
                      color: 'var(--sw-accent-contrast)',
                    }}
                    className="absolute right-5 bottom-5 w-12 h-12 rounded-full flex items-center justify-center shadow-xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                  >
                    {currentTrackId === topSong.id && isPlaying ? (
                      <Pause size={22} fill="currentColor" strokeWidth={0} />
                    ) : (
                      <Play size={22} fill="currentColor" strokeWidth={0} className="ml-0.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-3 min-w-0">
                <h2
                  className="text-lg font-bold"
                  style={{ color: 'var(--sw-text)' }}
                >
                  Songs
                </h2>
                <TrackList
                  tracks={results.songs.slice(0, 4)}
                  onNavigate={onNavigate}
                  onEditTrack={onEditTrack}
                  showAlbumColumn={false}
                  showDateColumn={false}
                />
              </div>
            </div>
          )}

          {activeTab === 'songs' && (
            <section className="space-y-3">
              <h2
                className="text-lg font-bold"
                style={{ color: 'var(--sw-text)' }}
              >
                Songs ({results.songs.length})
              </h2>
              {results.songs.length > 0 ? (
                <TrackList
                  tracks={results.songs}
                  onNavigate={onNavigate}
                  onEditTrack={onEditTrack}
                />
              ) : (
                <p
                  className="text-sm"
                  style={{ color: 'var(--sw-text-secondary)' }}
                >
                  No matching songs.
                </p>
              )}
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'artists') && results.artists.length > 0 && (
            <section className="space-y-3">
              <h2
                className="text-lg font-bold"
                style={{ color: 'var(--sw-text)' }}
              >
                Artists
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {results.artists.map((artist) => {
                  const active = Boolean(
                    currentTrackId && artist.trackIds.includes(currentTrackId)
                  );
                  return (
                    <MediaCard
                      key={artist.name}
                      title={artist.name}
                      subtitle={`Artist · ${artist.count} ${
                        artist.count === 1 ? 'song' : 'songs'
                      }`}
                      coverSrc={artist.cover}
                      circular
                      isActive={active}
                      isPlaying={active && isPlaying}
                      onClick={() => onNavigate({ page: 'artist', name: artist.name })}
                      onPlayClick={() =>
                        void playTrack(artist.trackIds[0], artist.trackIds)
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'albums') && results.albums.length > 0 && (
            <section className="space-y-3">
              <h2
                className="text-lg font-bold"
                style={{ color: 'var(--sw-text)' }}
              >
                Albums
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {results.albums.map((album) => {
                  const active = Boolean(
                    currentTrackId && album.trackIds.includes(currentTrackId)
                  );
                  return (
                    <MediaCard
                      key={album.name}
                      title={album.name}
                      subtitle={album.artist}
                      coverSrc={album.cover}
                      isActive={active}
                      isPlaying={active && isPlaying}
                      onClick={() => onNavigate({ page: 'album', name: album.name })}
                      onPlayClick={() =>
                        void playTrack(album.trackIds[0], album.trackIds)
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'playlists') &&
            results.playlists.length > 0 && (
              <section className="space-y-3">
                <h2
                  className="text-lg font-bold"
                  style={{ color: 'var(--sw-text)' }}
                >
                  Playlists
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                  {results.playlists.map((pl) => {
                    const cover =
                      pl.coverArtUrl ||
                      tracks.find((t) => t.id === pl.trackIds[0])?.coverArtUrl;
                    const active = Boolean(
                      currentTrackId && pl.trackIds.includes(currentTrackId)
                    );
                    return (
                      <MediaCard
                        key={pl.id}
                        title={pl.name}
                        subtitle={`${pl.trackIds.length} ${
                          pl.trackIds.length === 1 ? 'song' : 'songs'
                        }`}
                        coverSrc={cover}
                        isActive={active}
                        isPlaying={active && isPlaying}
                        onClick={() => onNavigate({ page: 'playlist', id: pl.id })}
                        onPlayClick={() => {
                          if (pl.trackIds.length > 0) {
                            void playTrack(pl.trackIds[0], pl.trackIds);
                          }
                        }}
                      />
                    );
                  })}
                </div>
              </section>
            )}
        </div>
      )}
    </div>
  );
}
