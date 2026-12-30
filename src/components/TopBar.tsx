import {
  ChevronLeft,
  ChevronRight,
  Search,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import type { RouteView } from '../types/music';

interface TopBarProps {
  route: RouteView;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onNavigate: (route: RouteView) => void;
  onOpenUploadModal: () => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  headerTint?: string;
}

export function TopBar({
  route,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onNavigate,
  onOpenUploadModal,
  searchQuery,
  onSearchQueryChange,
  headerTint,
}: TopBarProps) {
  return (
    <header
      style={{
        backgroundColor: headerTint || 'rgba(18, 18, 18, 0.88)',
      }}
      className="sticky top-0 z-30 h-16 px-4 md:px-6 flex items-center justify-between gap-4 backdrop-blur-md transition-colors duration-300"
    >
      {/* Left: History arrows + inline search input on Search view */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            aria-label="Go back"
            className="w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:bg-black transition-colors cursor-pointer"
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            aria-label="Go forward"
            className="w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:bg-black transition-colors cursor-pointer hidden sm:flex"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        {route.page === 'search' && (
          <div className="relative flex-1 max-w-sm">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#B3B3B3] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="What do you want to play?"
              autoFocus
              aria-label="Search songs, artists, albums, and playlists"
              className="w-full h-10 pl-10 pr-9 rounded-full bg-[#242424] hover:bg-[#2a2a2a] focus:bg-[#2a2a2a] text-sm text-white placeholder-[#B3B3B3] focus:outline-none focus:ring-2 focus:ring-white/80 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchQueryChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right: Upload Song CTA + Settings/Storage icon */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenUploadModal}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white text-black text-xs font-bold hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload size={14} strokeWidth={2.5} />
          <span>Upload Song</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'settings' })}
          aria-label="Settings and storage"
          title="Settings & Storage"
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            route.page === 'settings'
              ? 'bg-[#282828] text-[#1DB954]'
              : 'bg-black/70 text-[#B3B3B3] hover:text-white hover:bg-[#282828]'
          }`}
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
