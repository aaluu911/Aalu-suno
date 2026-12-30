import type { CSSProperties } from 'react';

export const AALUUSYNC_LOGO_SRC = '/assets/aistudio/Untitled_4b636bb3.jpg';

export type CircularLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<CircularLogoSize, string> = {
  xs: 'w-6 h-6',
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
  xl: 'w-14 h-14',
};

interface CircularBrandLogoProps {
  size?: CircularLogoSize | number;
  alt?: string;
  accentRing?: boolean;
  glowActive?: boolean;
  className?: string;
}

export function CircularBrandLogo({
  size = 'md',
  alt = 'aaluusync logo',
  accentRing = false,
  glowActive = false,
  className = '',
}: CircularBrandLogoProps) {
  const isNumericSize = typeof size === 'number';
  const sizeClass = className || (isNumericSize ? '' : SIZE_CLASSES[size]);

  const style: CSSProperties = {
    borderWidth: '1.5px',
    borderStyle: 'solid',
    borderColor: accentRing ? 'var(--accent-primary)' : 'var(--sw-border-strong)',
    boxShadow: glowActive
      ? '0 0 calc(8px + var(--sw-live-bass, 0) * 16px) var(--boom-glow)'
      : accentRing
        ? '0 0 0 2px var(--sw-accent-soft)'
        : '0 2px 8px rgba(0, 0, 0, 0.25)',
    background: 'var(--bg-elevated)',
    ...(isNumericSize && !className ? { width: size, height: size } : {}),
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none transition-[border-color,box-shadow] duration-200 ${sizeClass}`}
      style={style}
    >
      <img
        src={AALUUSYNC_LOGO_SRC}
        alt={alt}
        draggable={false}
        className="w-full h-full object-cover object-top"
      />
    </span>
  );
}
