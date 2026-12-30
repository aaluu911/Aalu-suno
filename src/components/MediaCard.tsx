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
      className="group relative flex flex-col p-3 rounded-lg bg-[#181818] hover:bg-[#282828] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954] w-full"
    >
      <div className="relative mb-3 aspect-square w-full">
        <CoverArt
          src={coverSrc}
          alt={title}
          rounded={circular ? 'full' : 'md'}
          className="w-full h-full shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          iconSize={36}
        />
        <button
          type="button"
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          onClick={(e) => {
            e.stopPropagation();
            onPlayClick();
          }}
          className={`absolute right-2 bottom-2 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ed760] hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-[0_8px_16px_rgba(0,0,0,0.45)] transition-all duration-200 cursor-pointer ${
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
          className={`text-sm font-semibold truncate ${
            isActive ? 'text-[#1DB954]' : 'text-white'
          }`}
        >
          {title}
        </p>
        <p className="text-xs text-[#B3B3B3] mt-1 line-clamp-2 leading-relaxed">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
