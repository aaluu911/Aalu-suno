import { Music2 } from 'lucide-react';
import { useState } from 'react';
import { getCoverImageClassName } from '../utils/format';

interface CoverArtProps {
  src?: string;
  alt: string;
  className?: string;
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
  iconSize = 24,
  rounded = 'md',
}: CoverArtProps) {
  const [hasError, setHasError] = useState(false);

  const showFallback = !src || hasError;

  return (
    <div
      style={{
        background: showFallback
          ? 'linear-gradient(135deg, var(--sw-hover) 0%, var(--sw-elevated) 100%)'
          : undefined,
      }}
      className={`relative overflow-hidden shrink-0 ${ROUNDED_MAP[rounded]} ${className}`}
    >
      {showFallback ? (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ color: 'var(--sw-text-muted)' }}
        >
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
