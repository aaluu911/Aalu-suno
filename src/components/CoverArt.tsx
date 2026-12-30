import { Music2 } from 'lucide-react';
import { useState } from 'react';
import { getCoverImageClassName } from '../utils/format';

interface CoverArtProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
  iconSize?: number;
  rounded?: 'sm' | 'md' | 'lg' | 'full' | 'none';
}

const ROUNDED_MAP = {
  none: 'rounded-none',
  sm: 'rounded',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

export function CoverArt({
  src,
  alt,
  className = '',
  fallbackGradient = 'from-[#2a2a2a] to-[#181818]',
  iconSize = 24,
  rounded = 'md',
}: CoverArtProps) {
  const [hasError, setHasError] = useState(false);

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${fallbackGradient} shrink-0 ${ROUNDED_MAP[rounded]} ${className}`}
    >
      {showFallback ? (
        <div className="absolute inset-0 flex items-center justify-center text-[#727272]">
          <Music2 size={iconSize} strokeWidth={1.6} />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ${getCoverImageClassName(
            src
          )}`}
        />
      )}
    </div>
  );
}
