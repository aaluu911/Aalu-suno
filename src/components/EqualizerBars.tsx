interface EqualizerBarsProps {
  active?: boolean;
  className?: string;
}

export function EqualizerBars({ active = true, className = '' }: EqualizerBarsProps) {
  return (
    <span
      aria-label="Playing"
      className={`inline-flex items-end justify-center gap-[2px] w-3.5 h-3.5 ${className}`}
    >
      <span
        className={`w-[2.5px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'sw-eq-bar-1' : 'scale-y-[0.35]'
        }`}
      />
      <span
        className={`w-[2.5px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'sw-eq-bar-2' : 'scale-y-[0.65]'
        }`}
      />
      <span
        className={`w-[2.5px] h-full rounded-[1px] bg-[#1DB954] ${
          active ? 'sw-eq-bar-3' : 'scale-y-[0.45]'
        }`}
      />
    </span>
  );
}
