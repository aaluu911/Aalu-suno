import { useCallback, useEffect, useRef, useState } from 'react';
import { AaluuLabsIntro } from './components/AaluuLabsIntro';
import { BoomOverlay } from './components/BoomOverlay';
import { BottomPlayer } from './components/BottomPlayer';
import { EditTrackModal } from './components/EditTrackModal';
import { PlaylistModal } from './components/PlaylistModal';
import { RightPanel } from './components/RightPanel';
import { MobileBottomNav, Sidebar } from './components/Sidebar';
import { ThemeSwitcherModal } from './components/ThemeSwitcherModal';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';
import { PlaylistPage } from './pages/PlaylistPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { UploadPage } from './pages/UploadPage';
import type { Playlist, RouteView, Track } from './types/music';

function AppShell({ showIntro }: { showIntro: boolean }) {
  const { isLoading, createPlaylist, updatePlaylistDetails } = useLibrary();
  const { sidebarWidth, sidebarCollapsed, setSidebarWidth } = usePlayer();

  const [navHistory, setNavHistory] = useState<RouteView[]>([{ page: 'home' }]);
  const [navIndex, setNavIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const resizingRef = useRef(false);

  const route = navHistory[navIndex] ?? { page: 'home' };

  const navigate = useCallback(
    (next: RouteView) => {
      if (next.page === 'search') {
        if (typeof next.initialGenre === 'string') {
          setSearchQuery(next.initialGenre);
        } else if (typeof next.initialQuery === 'string') {
          setSearchQuery(next.initialQuery);
        }
      }
      setNavHistory((prev) => {
        const sliced = prev.slice(0, navIndex + 1);
        return [...sliced, next];
      });
      setNavIndex((prev) => prev + 1);
      if (mainScrollRef.current) {
        mainScrollRef.current.scrollTop = 0;
      }
    },
    [navIndex]
  );

  const canGoBack = navIndex > 0;
  const canGoForward = navIndex < navHistory.length - 1;

  const goBack = useCallback(() => {
    if (navIndex > 0) {
      setNavIndex((prev) => prev - 1);
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    }
  }, [navIndex]);

  const goForward = useCallback(() => {
    if (navIndex < navHistory.length - 1) {
      setNavIndex((prev) => prev + 1);
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    }
  }, [navHistory.length, navIndex]);

  const openUploadModal = useCallback((files?: File[]) => {
    if (files && files.length > 0) {
      setDroppedFiles(files);
    }
    setUploadModalOpen(true);
  }, []);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      setSidebarWidth(e.clientX - 8);
    };
    const onMouseUp = () => {
      if (resizingRef.current) {
        resizingRef.current = false;
        document.body.style.cursor = '';
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [setSidebarWidth]);

  const openCreatePlaylistModal = useCallback(() => {
    setEditingPlaylist(null);
    setPlaylistModalOpen(true);
  }, []);

  const openEditPlaylistModal = useCallback((pl: Playlist) => {
    setEditingPlaylist(pl);
    setPlaylistModalOpen(true);
  }, []);

  const handleSavePlaylist = useCallback(
    async (data: {
      name: string;
      description: string;
      coverFile?: File | null;
      removeCover?: boolean;
    }) => {
      if (editingPlaylist) {
        await updatePlaylistDetails(editingPlaylist.id, data);
      } else {
        const created = await createPlaylist(data);
        navigate({ page: 'playlist', id: created.id });
      }
    },
    [createPlaylist, editingPlaylist, navigate, updatePlaylistDetails]
  );

  return (
    <div className="sw-canvas h-screen w-screen flex flex-col overflow-hidden">
      {/* Main 3-column desktop shell */}
      <div className="flex-1 min-h-0 flex gap-0 md:gap-2 p-0 md:p-2 pb-0 overflow-hidden">
        <Sidebar
          route={route}
          onNavigate={navigate}
          onCreatePlaylist={openCreatePlaylistModal}
          onOpenUploadModal={() => openUploadModal()}
        />

        {/* Desktop sidebar resize handle */}
        {!sidebarCollapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            onMouseDown={() => {
              resizingRef.current = true;
              document.body.style.cursor = 'col-resize';
            }}
            style={{ left: sidebarWidth + 8 }}
            className="hidden md:block w-1.5 -mx-2 z-20 cursor-col-resize hover:bg-[var(--sw-surface-subtle-hover)] transition-colors rounded-full"
          />
        )}

        {/* Main Content Panel */}
        <main
          ref={mainScrollRef}
          className="sw-surface flex-1 min-w-0 md:rounded-lg overflow-y-auto sw-scroll relative flex flex-col"
        >
          <TopBar
            route={route}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onGoBack={goBack}
            onGoForward={goForward}
            onNavigate={navigate}
            onOpenUploadModal={() => openUploadModal()}
            searchQuery={searchQuery}
            onSearchQueryChange={(val) => {
              setSearchQuery(val);
              if (route.page !== 'search') {
                navigate({ page: 'search', initialQuery: val });
              }
            }}
          />

          <div className="flex-1">
            {isLoading ? (
              <div className="px-6 py-8 space-y-6 animate-pulse">
                <div
                  className="h-8 w-52 rounded-md"
                  style={{ background: 'var(--sw-surface-subtle)' }}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[72px] rounded-md"
                      style={{ background: 'var(--sw-surface-subtle)' }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <>
                {route.page === 'home' && (
                  <HomePage
                    onNavigate={navigate}
                    onOpenUploadModal={openUploadModal}
                  />
                )}

                {route.page === 'search' && (
                  <SearchPage
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    onNavigate={navigate}
                    onEditTrack={setEditingTrack}
                    onOpenUploadModal={() => openUploadModal()}
                  />
                )}

                {route.page === 'upload' && <UploadPage onNavigate={navigate} />}

                {route.page === 'settings' && <SettingsPage />}

                {(route.page === 'liked' ||
                  route.page === 'recent' ||
                  route.page === 'playlist' ||
                  route.page === 'album' ||
                  route.page === 'artist') && (
                  <PlaylistPage
                    route={route}
                    onNavigate={navigate}
                    onEditTrack={setEditingTrack}
                    onEditPlaylist={openEditPlaylistModal}
                    onOpenUploadModal={() => openUploadModal()}
                    onRequestCreatePlaylist={openCreatePlaylistModal}
                  />
                )}
              </>
            )}
          </div>

          {!showIntro && (
            <footer
              aria-label="App credit"
              className="mt-auto px-4 pt-6 pb-24 md:pb-10 flex justify-center shrink-0 select-none"
            >
              <div className="sw-credit-pill inline-flex items-baseline gap-1.5 rounded-full px-4 py-1.5 backdrop-blur-sm">
                <span className="sw-font-space-mono text-[11px] tracking-[0.15em] opacity-60 lowercase">
                  created by
                </span>
                <span className="sw-font-syne sw-credit-author text-[13px] font-bold tracking-[0.03em] hover:text-[var(--accent-primary)] hover:drop-shadow-[0_0_8px_var(--accent-primary)] transition-all duration-300">
                  Aadesh
                </span>
                <span className="sw-font-space-mono text-[11px] tracking-[0.15em] opacity-60 lowercase">
                  • © 2027
                </span>
              </div>
            </footer>
          )}
        </main>

        {/* Right Contextual Now Playing / Queue Panel */}
        <RightPanel onNavigate={navigate} onEditTrack={setEditingTrack} />
      </div>

      {/* Persistent Bottom Player */}
      <BottomPlayer onNavigate={navigate} />

      {/* Mobile Navigation */}
      <MobileBottomNav route={route} onNavigate={navigate} />

      {/* Modals & Toasts */}
      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => {
          setUploadModalOpen(false);
          setDroppedFiles(null);
        }}
        initialFiles={droppedFiles}
        onInitialFilesHandled={() => setDroppedFiles(null)}
      />

      <PlaylistModal
        isOpen={playlistModalOpen}
        editingPlaylist={editingPlaylist}
        onClose={() => {
          setPlaylistModalOpen(false);
          setEditingPlaylist(null);
        }}
        onSave={handleSavePlaylist}
      />

      <EditTrackModal
        track={editingTrack}
        onClose={() => setEditingTrack(null)}
      />

      <BoomOverlay />

      <ThemeSwitcherModal />

      <ToastContainer />
    </div>
  );
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  return (
    <ThemeProvider>
      <LibraryProvider>
        <PlayerProvider>
          <AppShell showIntro={showIntro} />
          {showIntro && <AaluuLabsIntro onComplete={handleIntroComplete} />}
        </PlayerProvider>
      </LibraryProvider>
    </ThemeProvider>
  );
}
