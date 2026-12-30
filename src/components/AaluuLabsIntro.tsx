import { useCallback, useEffect, useRef, useState } from 'react';

interface AaluuLabsIntroProps {
  onComplete: () => void;
}

const TOTAL_DURATION_MS = 3500;
const EXIT_START_MS = 3000;
const SKIP_EXIT_MS = 180;
const REDUCED_HOLD_MS = 950;
const REDUCED_TOTAL_MS = 1220;

export function AaluuLabsIntro({ onComplete }: AaluuLabsIntroProps) {
  const [prefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [isExiting, setIsExiting] = useState(false);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      window.clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearAllTimers();
    onComplete();
  }, [clearAllTimers, onComplete]);

  useEffect(() => {
    const exitDelay = prefersReducedMotion ? REDUCED_HOLD_MS : EXIT_START_MS;
    const totalDelay = prefersReducedMotion ? REDUCED_TOTAL_MS : TOTAL_DURATION_MS;

    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, exitDelay);

    const completeTimer = window.setTimeout(() => {
      finishIntro();
    }, totalDelay);

    timersRef.current.push(exitTimer, completeTimer);

    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers, finishIntro, prefersReducedMotion]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) return;
    clearAllTimers();
    setIsExiting(true);
    const skipTimer = window.setTimeout(() => {
      finishIntro();
    }, SKIP_EXIT_MS);
    timersRef.current.push(skipTimer);
  }, [clearAllTimers, finishIntro]);

  return (
    <div
      role="dialog"
      aria-label="AALUU LABS opening intro"
      aria-modal="true"
      className={`aal-stage fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none ${
        isExiting
          ? prefersReducedMotion
            ? 'aal-stage-exit-reduced pointer-events-none'
            : 'aal-stage-exit pointer-events-none'
          : ''
      }`}
    >
      {/* Subtle radial spotlight / ambient pulse behind the lockup */}
      <div
        aria-hidden="true"
        className="aal-ambient-glow pointer-events-none absolute w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full"
      />

      {/* Ultra-fine studio vignette ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 28%, rgba(5, 6, 8, 0.56) 72%, #050608 100%)',
        }}
      />

      {/* Center studio emblem + lockup + tagline */}
      <div
        className={`relative z-10 flex flex-col items-center text-center px-6 ${
          prefersReducedMotion ? 'aal-reduced-fade' : ''
        }`}
      >
        {/* Minimal glowing geometric emblem with soft light sweep */}
        <div className="aal-emblem-wrap relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center overflow-hidden rounded-full">
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full"
            fill="none"
            aria-hidden="true"
            style={{
              filter: 'drop-shadow(0 0 18px rgba(196, 220, 255, 0.34))',
            }}
          >
            {/* Outer diamond prism frame */}
            <polygon
              points="60,8 112,60 60,112 8,60"
              stroke="rgba(235, 242, 255, 0.9)"
              strokeWidth="1.75"
              strokeLinejoin="miter"
              className="aal-emblem-stroke"
            />
            {/* Inner subtle rotated frame */}
            <polygon
              points="60,20 100,60 60,100 20,60"
              stroke="rgba(180, 205, 245, 0.28)"
              strokeWidth="1"
              strokeLinejoin="miter"
              className="aal-emblem-stroke-delay"
            />
            {/* Stylized geometric A peak */}
            <polyline
              points="40,80 60,34 80,80"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="square"
              strokeLinejoin="miter"
              className="aal-emblem-stroke-delay"
            />
            {/* Sonic horizon bar across the A */}
            <line
              x1="44"
              y1="66"
              x2="76"
              y2="66"
              stroke="rgba(196, 222, 255, 0.95)"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="aal-emblem-stroke-delay"
            />
            {/* Precision studio nodes */}
            <circle cx="60" cy="8" r="2.2" fill="#e6efff" />
            <circle cx="60" cy="112" r="2.2" fill="#e6efff" />
            <circle cx="60" cy="66" r="2" fill="#ffffff" />
          </svg>

          {/* Soft diagonal light sweep across the emblem */}
          {!prefersReducedMotion && (
            <div
              aria-hidden="true"
              className="aal-light-sweep pointer-events-none absolute inset-y-[-10%] w-12"
            />
          )}
        </div>

        {/* Hairline separator */}
        <div
          aria-hidden="true"
          className="aal-divider mt-6 sm:mt-7 h-px w-20 sm:w-24"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(220, 232, 255, 0.62) 50%, transparent 100%)',
          }}
        />

        {/* Studio Lockup: AALUU LABS */}
        <div className="aal-lockup relative mt-5 sm:mt-6 flex flex-col items-center">
          <h1
            className="aal-font-display aal-title-shimmer text-2xl sm:text-4xl md:text-[2.65rem] font-semibold uppercase tracking-[0.34em] sm:tracking-[0.42em] pl-[0.34em] sm:pl-[0.42em] leading-none whitespace-nowrap"
          >
            AALUU LABS
          </h1>

          {/* Soft flare highlight passing beneath the letters */}
          {!prefersReducedMotion && (
            <div
              aria-hidden="true"
              className="aal-flare-line pointer-events-none mt-2.5 h-px w-48 sm:w-72"
            />
          )}
        </div>

        {/* Refined italic editorial tagline */}
        <p
          className="aal-font-tagline aal-tagline mt-4 sm:mt-5 text-[15px] sm:text-lg md:text-[21px] italic font-light tracking-[0.09em] sm:tracking-[0.12em] leading-relaxed max-w-md"
          style={{ color: 'rgba(214, 220, 232, 0.86)' }}
        >
          Beyond pixels, beyond code, beyond ordinary.
        </p>

        {/* Subtle product attribution */}
        <span
          className="aal-tagline mt-7 text-[10px] sm:text-[11px] uppercase tracking-[0.36em] pl-[0.36em]"
          style={{ color: 'rgba(176, 186, 206, 0.45)' }}
        >
          presenting aaluusync
        </span>
      </div>

      {/* Bottom-right Skip button */}
      <button
        type="button"
        onClick={handleSkip}
        className="aal-skip-btn fixed bottom-6 right-6 z-20 px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.22em] font-medium transition-colors cursor-pointer backdrop-blur-md hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white/70"
        style={{
          color: 'rgba(232, 237, 248, 0.72)',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
        }}
      >
        Skip
      </button>
    </div>
  );
}
