import { Pause, Play } from 'lucide-react';
import { CoverArt } from './CoverArt';

interface MediaCardProps {
  title: string;
  subtitle: string;
  coverSrc?: string;
  isActive?: boolean;
  isPlaying?: boolean;
  circular?: boolean;
  onClick: () => void;
  onPlayClick: () => void;
}

export function MediaCard({
  title,
  subtitle,
  coverSrc,
  isActive = false,
  isPlaying = false,
  circular = false,
  onClick,
  onPlayClick,
}: MediaCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="sw-elevated sw-elevated-hover group relative flex flex-col p-3 rounded-lg cursor-pointer focus-visible:outline-none w-full"
      style={{ boxShadow: 'none' }}
    >
      <div className="relative mb-3 aspect-square w-full">
        <CoverArt
          src={coverSrc}
          alt={title}
          rounded={circular ? 'full' : 'md'}
          className="w-full h-full"
          iconSize={36}
        />
        <button
          type="button"
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          onClick={(e) => {
            e.stopPropagation();
            onPlayClick();
          }}
          style={{
            background: 'var(--sw-accent)',
            color: 'var(--sw-accent-contrast)',
            boxShadow: 'var(--sw-shadow-card)',
          }}
          className={`absolute right-2 bottom-2 w-11 h-11 rounded-full hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer ${
            isPlaying || isActive
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0'
          }`}
        >
          {isPlaying ? (
            <Pause size={20} fill="currentColor" strokeWidth={0} />
          ) : (
            <Play size={20} fill="currentColor" strokeWidth={0} className="ml-0.5" />
          )}
        </button>
      </div>
      <div className="min-w-0">
        <p
          className="text-sm font-semibold truncate"
          style={{ color: isActive ? 'var(--sw-accent)' : 'var(--sw-text)' }}
        >
          {title}
        </p>
        <p
          className="text-xs mt-1 line-clamp-2 leading-relaxed"
          style={{ color: 'var(--sw-text-secondary)' }}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}
