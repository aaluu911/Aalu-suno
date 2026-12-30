import {
  Clock,
  Disc3,
  Heart,
  Home,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { LibraryFilter, RouteView } from '../types/music';
import { CoverArt } from './CoverArt';
import { EqualizerBars } from './EqualizerBars';

interface SidebarProps {
  route: RouteView;
  onNavigate: (route: RouteView) => void;
  onCreatePlaylist: () => void;
  onOpenUploadModal: () => void;
}

const FILTER_OPTIONS: Array<{ value: LibraryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'playlists', label: 'Playlists' },
  { value: 'artists', label: 'Artists' },
  { value: 'albums', label: 'Albums' },
];

export function Sidebar({
  route,
  onNavigate,
  onCreatePlaylist,
  onOpenUploadModal,
}: SidebarProps) {
  const { tracks, playlists } = useLibrary();
  const { currentTrackId, isPlaying, sidebarWidth, sidebarCollapsed, setSidebarCollapsed } =
    usePlayer();
  const [filter, setFilter] = useState<LibraryFilter>('all');

  const likedCount = useMemo(() => tracks.filter((t) => t.isLiked).length, [tracks]);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; count: number; cover?: string }>();
    for (const t of tracks) {
      const existing = map.get(t.artist);
      if (existing) {
        existing.count += 1;
        if (!existing.cover && t.coverArtUrl) existing.cover = t.coverArtUrl;
      } else {
        map.set(t.artist, { name: t.artist, count: 1, cover: t.coverArtUrl });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);

  const albums = useMemo(() => {
    const map = new Map<
      string,
      { name: string; artist: string; count: number; cover?: string }
    >();
    for (const t of tracks) {
      const existing = map.get(t.album);
      if (existing) {
        existing.count += 1;
        if (!existing.cover && t.coverArtUrl) existing.cover = t.coverArtUrl;
      } else {
        map.set(t.album, {
          name: t.album,
          artist: t.artist,
          count: 1,
          cover: t.coverArtUrl,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks]);

  const isHome = route.page === 'home';
  const isSearch = route.page === 'search';

  const activePlaylistHasPlaying = (trackIds: string[]) =>
    Boolean(currentTrackId && trackIds.includes(currentTrackId));

  return (
    <aside
      style={{ width: sidebarCollapsed ? 76 : sidebarWidth }}
      className="hidden md:flex flex-col gap-2 shrink-0 h-full select-none"
    >
      {/* Top navigation card */}
      <nav
        aria-label="Primary navigation"
        className="bg-[#121212] rounded-lg px-3 py-3 flex flex-col gap-1"
      >
        <div
          className={`flex items-center ${
            sidebarCollapsed ? 'justify-center px-0 mb-2' : 'justify-between px-3 mb-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954] rounded"
          >
            <span className="w-7 h-7 rounded-full bg-[#1DB954] text-black flex items-center justify-center shrink-0">
              <Disc3 size={17} strokeWidth={2.4} />
            </span>
            {!sidebarCollapsed && (
              <span className="text-[17px] font-bold tracking-tight whitespace-nowrap">
                Soundwave
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className={`flex items-center gap-4 px-3 py-2.5 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            isHome ? 'text-white' : 'text-[#B3B3B3] hover:text-white'
          } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
          title="Home"
        >
          <Home size={22} strokeWidth={isHome ? 2.4 : 1.9} className="shrink-0" />
          {!sidebarCollapsed && <span>Home</span>}
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'search' })}
          className={`flex items-center gap-4 px-3 py-2.5 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            isSearch ? 'text-white' : 'text-[#B3B3B3] hover:text-white'
          } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
          title="Search"
        >
          <Search size={22} strokeWidth={isSearch ? 2.4 : 1.9} className="shrink-0" />
          {!sidebarCollapsed && <span>Search</span>}
        </button>
      </nav>

      {/* Library card */}
      <div className="bg-[#121212] rounded-lg flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Library header */}
        <div
          className={`flex items-center pt-3 pb-2 ${
            sidebarCollapsed ? 'flex-col gap-2 px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Expand Your Library' : 'Collapse Your Library'}
            className="flex items-center gap-3 text-[#B3B3B3] hover:text-white transition-colors cursor-pointer py-1 rounded"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={22} strokeWidth={1.9} />
            ) : (
              <>
                <Library size={22} strokeWidth={1.9} className="shrink-0" />
                <span className="text-sm font-semibold whitespace-nowrap">Your Library</span>
              </>
            )}
          </button>

          <div className={`flex items-center gap-1 ${sidebarCollapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={onOpenUploadModal}
              title="Upload music"
              aria-label="Upload music"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#1f1f1f] transition-colors cursor-pointer"
            >
              <Upload size={17} />
            </button>
            <button
              type="button"
              onClick={onCreatePlaylist}
              title="Create playlist"
              aria-label="Create playlist"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#1f1f1f] transition-colors cursor-pointer"
            >
              <Plus size={19} />
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#1f1f1f] transition-colors cursor-pointer"
              >
                <PanelLeftClose size={17} />
              </button>
            )}
          </div>
        </div>

        {/* Interactive filter controls */}
        {!sidebarCollapsed && (
          <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto sw-scroll-hidden">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-black'
                      : 'bg-[#232323] text-white hover:bg-[#2e2e2e]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable list */}
        <div className="flex-1 min-h-0 overflow-y-auto sw-scroll px-2 pb-3 space-y-0.5">
          {/* Upload quick action */}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'upload' })}
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                route.page === 'upload' ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
              }`}
            >
              <div className="w-12 h-12 rounded-md bg-[#1f2923] flex items-center justify-center text-[#1DB954] shrink-0">
                <Upload size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">Upload Music</p>
                <p className="text-xs text-[#B3B3B3] truncate">Add local audio files</p>
              </div>
            </button>
          )}

          {/* Liked Songs */}
          {(filter === 'all' || filter === 'playlists') && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'liked' })}
              title="Liked Songs"
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                route.page === 'liked' ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
              } ${sidebarCollapsed ? 'justify-center' : ''}`}
            >
              <div className="w-12 h-12 rounded-md bg-gradient-to-br from-[#450af5] to-[#c4efd9] flex items-center justify-center text-white shrink-0">
                <Heart size={20} fill="currentColor" strokeWidth={0} />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      route.page === 'liked' ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    Liked Songs
                  </p>
                  <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                    Playlist · {likedCount} {likedCount === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              )}
            </button>
          )}

          {/* Recently Added */}
          {(filter === 'all' || filter === 'playlists') && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'recent' })}
              title="Recently Added"
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                route.page === 'recent' ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
              } ${sidebarCollapsed ? 'justify-center' : ''}`}
            >
              <div className="w-12 h-12 rounded-md bg-gradient-to-br from-[#0d6f49] to-[#1a332a] flex items-center justify-center text-[#1DB954] shrink-0">
                <Clock size={20} />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      route.page === 'recent' ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    Recently Added
                  </p>
                  <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                    Smart list · {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              )}
            </button>
          )}

          {/* User Playlists */}
          {(filter === 'all' || filter === 'playlists') &&
            playlists.map((pl) => {
              const isSelected = route.page === 'playlist' && route.id === pl.id;
              const cover =
                pl.coverArtUrl ||
                tracks.find((t) => t.id === pl.trackIds[0])?.coverArtUrl;
              const isPlayingHere = isPlaying && activePlaylistHasPlaying(pl.trackIds);

              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'playlist', id: pl.id })}
                  title={pl.name}
                  className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <CoverArt src={cover} alt={pl.name} className="w-12 h-12" iconSize={18} />
                  {!sidebarCollapsed && (
                    <>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium truncate ${
                            isPlayingHere || isSelected ? 'text-[#1DB954]' : 'text-white'
                          }`}
                        >
                          {pl.name}
                        </p>
                        <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                          Playlist · {pl.trackIds.length}{' '}
                          {pl.trackIds.length === 1 ? 'song' : 'songs'}
                        </p>
                      </div>
                      {isPlayingHere && <EqualizerBars active className="mr-1 shrink-0" />}
                    </>
                  )}
                </button>
              );
            })}

          {/* Artists */}
          {filter === 'artists' &&
            artists.map((artist) => {
              const isSelected = route.page === 'artist' && route.name === artist.name;
              return (
                <button
                  key={artist.name}
                  type="button"
                  onClick={() => onNavigate({ page: 'artist', name: artist.name })}
                  title={artist.name}
                  className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <CoverArt
                    src={artist.cover}
                    alt={artist.name}
                    rounded="full"
                    className="w-12 h-12"
                    iconSize={18}
                  />
                  {!sidebarCollapsed && (
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">
                        {artist.name}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                        Artist · {artist.count} {artist.count === 1 ? 'song' : 'songs'}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}

          {/* Albums */}
          {filter === 'albums' &&
            albums.map((album) => {
              const isSelected = route.page === 'album' && route.name === album.name;
              return (
                <button
                  key={album.name}
                  type="button"
                  onClick={() => onNavigate({ page: 'album', name: album.name })}
                  title={album.name}
                  className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#282828]' : 'hover:bg-[#1f1f1f]'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <CoverArt
                    src={album.cover}
                    alt={album.name}
                    className="w-12 h-12"
                    iconSize={18}
                  />
                  {!sidebarCollapsed && (
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">
                        {album.name}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">
                        Album · {album.artist}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
        </div>
      </div>
    </aside>
  );
}

interface MobileNavProps {
  route: RouteView;
  onNavigate: (route: RouteView) => void;
}

export function MobileBottomNav({ route, onNavigate }: MobileNavProps) {
  const items: Array<{ label: string; icon: typeof Home; target: RouteView; active: boolean }> = [
    { label: 'Home', icon: Home, target: { page: 'home' }, active: route.page === 'home' },
    { label: 'Search', icon: Search, target: { page: 'search' }, active: route.page === 'search' },
    { label: 'Liked', icon: Heart, target: { page: 'liked' }, active: route.page === 'liked' },
    { label: 'Upload', icon: Upload, target: { page: 'upload' }, active: route.page === 'upload' },
    { label: 'Settings', icon: Settings, target: { page: 'settings' }, active: route.page === 'settings' },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden flex items-center justify-around bg-[#0b0b0b] border-t border-white/10 h-14 px-2 shrink-0"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate(item.target)}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[52px] h-11 text-[11px] font-medium transition-colors cursor-pointer ${
              item.active ? 'text-[#1DB954]' : 'text-[#B3B3B3]'
            }`}
          >
            <Icon size={19} strokeWidth={item.active ? 2.3 : 1.8} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
