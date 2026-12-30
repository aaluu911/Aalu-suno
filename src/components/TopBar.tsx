import {
  ChevronLeft,
  ChevronRight,
  Palette,
  Search,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { RouteView } from '../types/music';
import { CircularBrandLogo } from './CircularBrandLogo';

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
}: TopBarProps) {
  const { openThemeModal, currentThemeOption } = useTheme();

  return (
    <header className="sw-topbar sticky top-0 z-30 h-16 px-4 md:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile circular logo + History arrows + inline search input on Search view */}
      <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          aria-label="aaluusync Home"
          title="aaluusync"
          className="md:hidden shrink-0 rounded-full cursor-pointer hover:scale-105 transition-transform"
        >
          <CircularBrandLogo size={30} accentRing />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            aria-label="Go back"
            style={{
              background: 'var(--sw-surface-subtle)',
              color: 'var(--sw-text)',
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer"
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            aria-label="Go forward"
            style={{
              background: 'var(--sw-surface-subtle)',
              color: 'var(--sw-text)',
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer hidden sm:flex"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        {route.page === 'search' && (
          <div className="relative flex-1 max-w-sm">
            <Search
              size={17}
              style={{ color: 'var(--sw-text-muted)' }}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search your uploaded songs..."
              autoFocus
              aria-label="Search uploaded songs, artists, albums, and playlists"
              className="sw-input w-full h-10 pl-10 pr-9 rounded-full text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchQueryChange('')}
                style={{ color: 'var(--sw-text-secondary)' }}
                className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right: Upload Song CTA + Theme Switcher palette icon + Settings icon */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenUploadModal}
          style={{
            background: 'var(--sw-cta-bg)',
            color: 'var(--sw-cta-text)',
          }}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-xs font-bold hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload size={14} strokeWidth={2.5} />
          <span>Upload Song</span>
        </button>

        <button
          type="button"
          onClick={openThemeModal}
          aria-label={`Change theme (current: ${currentThemeOption.name})`}
          title={`Theme: ${currentThemeOption.name}`}
          style={{
            background: 'var(--sw-surface-subtle)',
            color: 'var(--sw-accent)',
          }}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer shrink-0"
        >
          <Palette size={17} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'settings' })}
          aria-label="Settings and storage"
          title="Settings & Storage"
          style={{
            background:
              route.page === 'settings'
                ? 'var(--sw-hover)'
                : 'var(--sw-surface-subtle)',
            color:
              route.page === 'settings'
                ? 'var(--sw-accent)'
                : 'var(--sw-text-secondary)',
          }}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer shrink-0"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
