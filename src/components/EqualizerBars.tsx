import { useEffect, useRef } from 'react';
import { usePlayer } from '../context/PlayerContext';

interface EqualizerBarsProps {
  active?: boolean;
  className?: string;
}

export function EqualizerBars({ active = true, className = '' }: EqualizerBarsProps) {
  const { analyserDataRef, effectsActive } = usePlayer();
  const bar1Ref = useRef<HTMLSpanElement>(null);
  const bar2Ref = useRef<HTMLSpanElement>(null);
  const bar3Ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!active || !effectsActive) return;

    let rafId: number;
    const draw = () => {
      const [b1, b2, b3] = analyserDataRef.current.barLevels;
      if (bar1Ref.current) bar1Ref.current.style.transform = `scaleY(${b1.toFixed(3)})`;
      if (bar2Ref.current) bar2Ref.current.style.transform = `scaleY(${b2.toFixed(3)})`;
      if (bar3Ref.current) bar3Ref.current.style.transform = `scaleY(${b3.toFixed(3)})`;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, analyserDataRef, effectsActive]);

  const useLive = active && effectsActive;

  return (
    <span
      aria-label="Playing"
      className={`inline-flex items-end justify-center gap-[2px] w-3.5 h-3.5 ${className}`}
    >
      <span
        ref={bar1Ref}
        className={`w-[2.5px] h-full rounded-[1px] origin-bottom ${
          useLive ? '' : active ? 'sw-eq-bar-1' : 'scale-y-[0.35]'
        }`}
        style={{
          background: 'var(--accent-primary)',
          willChange: useLive ? 'transform' : undefined,
        }}
      />
      <span
        ref={bar2Ref}
        className={`w-[2.5px] h-full rounded-[1px] origin-bottom ${
          useLive ? '' : active ? 'sw-eq-bar-2' : 'scale-y-[0.65]'
        }`}
        style={{
          background: 'var(--accent-secondary)',
          willChange: useLive ? 'transform' : undefined,
        }}
      />
      <span
        ref={bar3Ref}
        className={`w-[2.5px] h-full rounded-[1px] origin-bottom ${
          useLive ? '' : active ? 'sw-eq-bar-3' : 'scale-y-[0.45]'
        }`}
        style={{
          background: 'var(--accent-primary)',
          willChange: useLive ? 'transform' : undefined,
        }}
      />
    </span>
  );
}
