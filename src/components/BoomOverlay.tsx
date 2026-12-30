import {
  Activity,
  ChevronDown,
  Download,
  Heart,
  Palette,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Zap,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { THEME_OPTIONS, useTheme } from '../context/ThemeContext';
import type { BoomIntensity } from '../types/music';
import { formatDuration } from '../utils/format';
import { CircularBrandLogo } from './CircularBrandLogo';
import { CoverArt } from './CoverArt';

interface ShockwaveRipple {
  id: number;
  x: number;
  y: number;
  ringStyle: string;
}

interface LiveThemeColors {
  primary: string;
  secondary: string;
  glow: string;
  halo: string;
  elevated: string;
  ringStyle: string;
}

function readThemeBoomTokens(): LiveThemeColors {
  const styles = getComputedStyle(document.documentElement);
  return {
    primary: styles.getPropertyValue('--accent-primary').trim() || '#1db954',
    secondary: styles.getPropertyValue('--accent-secondary').trim() || '#1ed760',
    glow: styles.getPropertyValue('--boom-glow').trim() || 'rgba(29, 185, 84, 0.5)',
    halo: styles.getPropertyValue('--boom-halo').trim() || 'rgba(29, 185, 84, 0.25)',
    elevated: styles.getPropertyValue('--bg-elevated').trim() || '#181818',
    ringStyle: styles.getPropertyValue('--boom-ring-style').trim() || 'crisp',
  };
}

const INTENSITY_OPTIONS: Array<{ value: BoomIntensity; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'heavy', label: 'Heavy' },
];

export function BoomOverlay() {
  const { toggleLike, downloadTrack } = useLibrary();
  const { theme, setTheme, currentThemeOption } = useTheme();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    beatSyncEnabled,
    boomIntensity,
    effectsActive,
    isBoomHit,
    boomOverlayOpen,
    analyserDataRef,
    closeBoomOverlay,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    toggleShuffle,
    cycleRepeatMode,
    toggleBeatSync,
    setBoomIntensity,
    triggerBoom,
  } = usePlayer();

  const overlayRef = useRef<HTMLDivElement>(null);
  const ringCanvasRef = useRef<HTMLCanvasElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const themeColorsRef = useRef<LiveThemeColors>(readThemeBoomTokens());
  const vinylAngleRef = useRef(0);
  const vinylDiscRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);

  const [ripples, setRipples] = useState<ShockwaveRipple[]>([]);
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  // Immediately re-read CSS variables whenever active theme changes (no playback interruption!)
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      themeColorsRef.current = readThemeBoomTokens();
    });
    return () => window.cancelAnimationFrame(id);
  }, [theme, boomOverlayOpen]);

  const spawnRipple = useCallback(
    (clientX: number, clientY: number) => {
      const container = overlayRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const id = rippleIdRef.current + 1;
      rippleIdRef.current = id;
      const ringStyle = themeColorsRef.current.ringStyle || 'crisp';

      setRipples((prev) => [...prev.slice(-7), { id, x, y, ringStyle }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 980);
    },
    []
  );

  const handleBoomInteraction = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      triggerBoom();
      if (effectsActive) {
        spawnRipple(e.clientX, e.clientY);
      }
    },
    [effectsActive, spawnRipple, triggerBoom]
  );

  const handleBoomButton = useCallback(() => {
    triggerBoom();
    const container = overlayRef.current;
    if (container && effectsActive) {
      const rect = container.getBoundingClientRect();
      spawnRipple(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
    }
  }, [effectsActive, spawnRipple, triggerBoom]);

  // Live 60fps Canvas radial ring + bottom waveform visualiser
  useEffect(() => {
    if (!boomOverlayOpen) return;

    let rafId: number;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const colors = themeColorsRef.current;
      const style = colors.ringStyle;
      const data = analyserDataRef.current;
      const freq = data.freqData;
      const bass = effectsActive ? data.bassLevel : 0;

      // Retro Vinyl subtle beat-reactive rotation speed boost
      if (style === 'vinyl' && vinylDiscRef.current) {
        if (isPlaying || bass > 0.08) {
          const degPerSec = 26 + bass * 95;
          vinylAngleRef.current = (vinylAngleRef.current + degPerSec * dt) % 360;
          vinylDiscRef.current.style.transform = `rotate(${vinylAngleRef.current.toFixed(2)}deg)`;
        }
      }

      // 1. Draw Circular Radial Equalizer Ring around cover art
      const ringCanvas = ringCanvasRef.current;
      if (ringCanvas) {
        const ctx = ringCanvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const logicalSize = 460;
          if (ringCanvas.width !== logicalSize * dpr || ringCanvas.height !== logicalSize * dpr) {
            ringCanvas.width = logicalSize * dpr;
            ringCanvas.height = logicalSize * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, logicalSize, logicalSize);

          const cx = logicalSize / 2;
          const cy = logicalSize / 2;
          const baseRadius = 148 + bass * (style === 'soft' ? 14 : 18);
          const bars = 64;

          ctx.save();
          if (style === 'cyber' || style === 'glass' || style === 'vinyl') {
            ctx.shadowColor = colors.glow;
            ctx.shadowBlur = 12 + bass * 22;
          } else if (style === 'soft' || style === 'organic') {
            ctx.shadowColor = colors.halo;
            ctx.shadowBlur = 18 + bass * 18;
          }

          if (style === 'soft' || style === 'organic') {
            // Smooth closed wave aura ring for Soft Pastel & Matcha Forest
            ctx.beginPath();
            for (let i = 0; i <= bars; i += 1) {
              const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
              const binIdx = Math.floor(((i % bars) / bars) * (freq.length * 0.72));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.08;
              const radius = baseRadius + amp * (style === 'soft' ? 40 : 34) + bass * 10;
              const x = cx + Math.cos(angle) * radius;
              const y = cy + Math.sin(angle) * radius;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = colors.primary;
            ctx.lineWidth = style === 'soft' ? 3.5 : 3;
            ctx.globalAlpha = 0.72 + bass * 0.25;
            ctx.stroke();

            // Outer soft secondary halo ring
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius + 16 + bass * 26, 0, Math.PI * 2);
            ctx.strokeStyle = colors.secondary;
            ctx.lineWidth = style === 'soft' ? 6 : 2.5;
            ctx.globalAlpha = 0.28 + bass * 0.35;
            ctx.stroke();
          } else if (style === 'cyber') {
            // Dual magenta/cyan high-energy sharp radial spikes
            for (let i = 0; i < bars; i += 1) {
              const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
              const binIdx = Math.floor((i / bars) * (freq.length * 0.78));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.05;
              const spikeLen = 10 + amp * 58 + bass * 16;

              const x1 = cx + Math.cos(angle) * baseRadius;
              const y1 = cy + Math.sin(angle) * baseRadius;
              const x2 = cx + Math.cos(angle) * (baseRadius + spikeLen);
              const y2 = cy + Math.sin(angle) * (baseRadius + spikeLen);

              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.strokeStyle = i % 2 === 0 ? colors.primary : colors.secondary;
              ctx.lineWidth = 2.6;
              ctx.lineCap = 'butt';
              ctx.globalAlpha = 0.8 + amp * 0.2;
              ctx.stroke();
            }

            // Secondary neon inner ring
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius - 6, 0, Math.PI * 2);
            ctx.strokeStyle = colors.secondary;
            ctx.lineWidth = 1.6;
            ctx.globalAlpha = 0.45 + bass * 0.45;
            ctx.stroke();
          } else if (style === 'glass') {
            // Translucent frosted refraction ring + glassy rounded spokes
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius + 8 + bass * 20, 0, Math.PI * 2);
            ctx.strokeStyle = colors.secondary;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.25 + bass * 0.4;
            ctx.stroke();

            for (let i = 0; i < bars; i += 1) {
              const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
              const binIdx = Math.floor((i / bars) * (freq.length * 0.7));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.06;
              const len = 8 + amp * 44;

              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(angle) * baseRadius, cy + Math.sin(angle) * baseRadius);
              ctx.lineTo(
                cx + Math.cos(angle) * (baseRadius + len),
                cy + Math.sin(angle) * (baseRadius + len)
              );
              ctx.strokeStyle = colors.primary;
              ctx.lineWidth = 3.2;
              ctx.lineCap = 'round';
              ctx.globalAlpha = 0.55 + amp * 0.4;
              ctx.stroke();
            }
          } else if (style === 'vinyl') {
            // Warm golden halo + VU-meter segmented ticks
            ctx.beginPath();
            ctx.arc(cx, cy, baseRadius + 6 + bass * 16, 0, Math.PI * 2);
            ctx.strokeStyle = colors.primary;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.35 + bass * 0.45;
            ctx.stroke();

            for (let i = 0; i < 48; i += 1) {
              const angle = (i / 48) * Math.PI * 2 - Math.PI / 2;
              const binIdx = Math.floor((i / 48) * (freq.length * 0.72));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.06;
              const segments = Math.max(1, Math.round(amp * 5));
              for (let s = 0; s < segments; s += 1) {
                const rIn = baseRadius + 10 + s * 8;
                const rOut = rIn + 5;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(angle) * rIn, cy + Math.sin(angle) * rIn);
                ctx.lineTo(cx + Math.cos(angle) * rOut, cy + Math.sin(angle) * rOut);
                ctx.strokeStyle = s >= 4 ? colors.secondary : colors.primary;
                ctx.lineWidth = 3.5;
                ctx.lineCap = 'round';
                ctx.globalAlpha = 0.55 + s * 0.09;
                ctx.stroke();
              }
            }
          } else {
            // Midnight Obsidian crisp emerald shockwave ring + tight equalizer bars
            for (let i = 0; i < bars; i += 1) {
              const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
              const binIdx = Math.floor((i / bars) * (freq.length * 0.75));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.05;
              const len = 6 + amp * 48 + bass * 10;

              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(angle) * baseRadius, cy + Math.sin(angle) * baseRadius);
              ctx.lineTo(
                cx + Math.cos(angle) * (baseRadius + len),
                cy + Math.sin(angle) * (baseRadius + len)
              );
              ctx.strokeStyle = amp > 0.65 ? colors.secondary : colors.primary;
              ctx.lineWidth = 3;
              ctx.lineCap = 'round';
              ctx.globalAlpha = 0.75 + amp * 0.25;
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // 2. Draw bottom frequency/waveform bar visualiser across full width
      const waveCanvas = waveCanvasRef.current;
      if (waveCanvas) {
        const wCtx = waveCanvas.getContext('2d');
        if (wCtx) {
          const rect = waveCanvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const width = Math.max(300, Math.floor(rect.width));
          const height = Math.max(48, Math.floor(rect.height));

          if (waveCanvas.width !== width * dpr || waveCanvas.height !== height * dpr) {
            waveCanvas.width = width * dpr;
            waveCanvas.height = height * dpr;
          }
          wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          wCtx.clearRect(0, 0, width, height);

          if (style === 'soft') {
            // Smooth pastel curve wave
            const grad = wCtx.createLinearGradient(0, 0, width, 0);
            grad.addColorStop(0, colors.primary);
            grad.addColorStop(0.5, colors.secondary);
            grad.addColorStop(1, colors.primary);

            wCtx.beginPath();
            wCtx.moveTo(0, height);
            const steps = 48;
            for (let i = 0; i <= steps; i += 1) {
              const x = (i / steps) * width;
              const binIdx = Math.floor((i / steps) * (freq.length * 0.72));
              const amp = effectsActive ? (freq[binIdx] || 0) / 255 : 0.05;
              const y = height - (8 + amp * (height - 16));
              if (i === 0) {
                wCtx.lineTo(x, y);
              } else {
                const prevX = ((i - 1) / steps) * width;
                const cpX = (prevX + x) / 2;
                wCtx.quadraticCurveTo(cpX, y, x, y);
              }
            }
            wCtx.lineTo(width, height);
            wCtx.closePath();
            wCtx.fillStyle = grad;
            wCtx.globalAlpha = 0.28 + bass * 0.25;
            wCtx.fill();

            wCtx.strokeStyle = colors.primary;
            wCtx.lineWidth = 2;
            wCtx.globalAlpha = 0.75;
            wCtx.stroke();
          } else {
            const barCount = Math.min(72, Math.max(28, Math.floor(width / 16)));
            const gap = style === 'cyber' ? 4 : 6;
            const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);

            for (let i = 0; i < barCount; i += 1) {
              const mirrorIdx =
                i < barCount / 2
                  ? Math.floor(((barCount / 2 - i) / (barCount / 2)) * (freq.length * 0.68))
                  : Math.floor(((i - barCount / 2) / (barCount / 2)) * (freq.length * 0.68));
              const amp = effectsActive ? (freq[mirrorIdx] || 0) / 255 : 0.06;
              const barH = Math.max(4, amp * (height - 8) + bass * 4);
              const x = i * (barWidth + gap);
              const y = height - barH;

              if (style === 'cyber') {
                wCtx.fillStyle = i % 2 === 0 ? colors.primary : colors.secondary;
                wCtx.globalAlpha = 0.65 + amp * 0.35;
                wCtx.fillRect(x, y, barWidth, barH);
              } else if (style === 'organic' || style === 'glass') {
                const grad = wCtx.createLinearGradient(0, y, 0, height);
                grad.addColorStop(0, colors.secondary);
                grad.addColorStop(1, colors.primary);
                wCtx.fillStyle = grad;
                wCtx.globalAlpha = style === 'glass' ? 0.55 + amp * 0.35 : 0.7 + amp * 0.3;
                wCtx.beginPath();
                wCtx.roundRect(x, y, barWidth, barH, barWidth / 2);
                wCtx.fill();
              } else if (style === 'vinyl') {
                const grad = wCtx.createLinearGradient(0, height, 0, 0);
                grad.addColorStop(0, colors.secondary);
                grad.addColorStop(1, colors.primary);
                wCtx.fillStyle = grad;
                wCtx.globalAlpha = 0.7 + amp * 0.3;
                wCtx.beginPath();
                wCtx.roundRect(x, y, barWidth, barH, 2);
                wCtx.fill();
              } else {
                wCtx.fillStyle = amp > 0.6 ? colors.secondary : colors.primary;
                wCtx.globalAlpha = 0.55 + amp * 0.4;
                wCtx.beginPath();
                wCtx.roundRect(x, y, barWidth, barH, 2);
                wCtx.fill();
              }
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [analyserDataRef, boomOverlayOpen, effectsActive, isPlaying, theme]);

  if (!boomOverlayOpen || !currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const ringStyle = themeColorsRef.current.ringStyle || 'crisp';

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Expanded Boom View"
      onClick={handleBoomInteraction}
      style={{
        background: 'var(--sw-canvas-bg)',
        color: 'var(--sw-text)',
      }}
      className="fixed inset-0 z-[110] flex flex-col justify-between overflow-hidden select-none sw-panel-enter"
    >
      {/* Dynamic Ambient Background Mesh Pulsing with Bass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, var(--boom-glow) 0%, var(--boom-halo) 28%, transparent 66%)',
          opacity: effectsActive ? 'calc(0.14 + var(--sw-live-bass, 0) * 0.45)' : 0.14,
          transform: effectsActive ? 'scale(calc(0.95 + var(--sw-live-bass, 0) * 0.18))' : 'none',
          transition: 'opacity 100ms ease-out, transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* Cyberpunk subtle beat flash */}
      {theme === 'cyberpunk' && isBoomHit && effectsActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sw-cyber-flash-active"
          style={{
            background:
              'linear-gradient(125deg, var(--boom-flash) 0%, transparent 45%, var(--boom-glow) 100%)',
          }}
        />
      )}

      {/* Interactive Click-to-Boom Shockwave Ripples */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {ripples.map((r) => (
          <span
            key={r.id}
            style={{
              left: r.x,
              top: r.y,
              width: 140,
              height: 140,
            }}
            className={`absolute rounded-full sw-ripple-${r.ringStyle}`}
          />
        ))}
      </div>

      {/* Top Bar inside BoomOverlay */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex items-center justify-between gap-4 px-5 md:px-8 py-4"
      >
        <button
          type="button"
          onClick={closeBoomOverlay}
          aria-label="Close Boom View"
          style={{
            background: 'var(--sw-surface-subtle)',
            color: 'var(--sw-text)',
            border: '1px solid var(--sw-border)',
          }}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer"
        >
          <ChevronDown size={17} />
          <span>Back</span>
        </button>

        {/* Subtle circular brand badge in expanded Boom View */}
        <div
          className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full"
          style={{
            background: 'var(--sw-surface-subtle)',
            border: '1px solid var(--sw-border)',
          }}
        >
          <CircularBrandLogo
            size={26}
            accentRing
            glowActive={effectsActive && isPlaying}
            alt="aaluusync emblem"
          />
          <span
            className="text-xs font-bold tracking-tight"
            style={{ color: 'var(--sw-text)' }}
          >
            aaluusync
          </span>
        </div>

        {/* Live Theme Switcher Pill inside BoomOverlay */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setThemePickerOpen((prev) => !prev)}
            style={{
              background: 'var(--sw-surface-subtle)',
              color: 'var(--sw-text)',
              border: '1px solid var(--sw-border)',
            }}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer"
          >
            <Palette size={15} style={{ color: 'var(--accent-primary)' }} />
            <span className="hidden sm:inline">{currentThemeOption.name}</span>
            <span className="sm:hidden">Theme</span>
          </button>

          {themePickerOpen && (
            <div className="sw-menu sw-panel-enter absolute right-0 top-11 w-60 rounded-xl p-1.5 shadow-2xl z-30">
              {THEME_OPTIONS.map((opt) => {
                const selected = opt.id === theme;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTheme(opt.id);
                      setThemePickerOpen(false);
                    }}
                    style={{
                      background: selected ? 'var(--sw-accent-soft)' : 'transparent',
                      color: 'var(--sw-text)',
                    }}
                    className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium hover:bg-[var(--sw-surface-subtle-hover)] transition-colors cursor-pointer"
                  >
                    <span className="truncate">{opt.name}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ background: opt.preview.accent }}
                      />
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ background: opt.preview.accentSecondary }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Center: Radial Equalizer Ring + Reactive Album Art */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-6 gap-5">
        <div className="relative w-[300px] h-[300px] sm:w-[390px] sm:h-[390px] md:w-[440px] md:h-[440px] flex items-center justify-center">
          {/* Live Radial Frequency Canvas */}
          <canvas
            ref={ringCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          />

          {/* Retro Vinyl background rotating disc */}
          {ringStyle === 'vinyl' && (
            <div
              ref={vinylDiscRef}
              aria-hidden="true"
              className="pointer-events-none absolute w-[240px] h-[240px] sm:w-[270px] sm:h-[270px] rounded-full"
              style={{
                background:
                  'repeating-radial-gradient(circle, #18120e 0px, #18120e 3px, #2b211a 4px, #140f0b 6px)',
                border: '2px solid var(--accent-primary)',
                boxShadow: '0 0 36px var(--boom-glow)',
              }}
            />
          )}

          {/* Soft Glow Halo Behind Art */}
          <div
            aria-hidden="true"
            className="sw-boom-glow-ring pointer-events-none absolute w-[210px] h-[210px] sm:w-[250px] sm:h-[250px] rounded-2xl"
            style={{
              background: 'radial-gradient(circle, var(--boom-glow) 0%, transparent 72%)',
              filter: 'blur(26px)',
            }}
          />

          {/* Clickable Album Art Card */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleBoomInteraction(e);
            }}
            aria-label="Click artwork for boom punch"
            title="Click to Boom!"
            className={`sw-boom-art relative w-[205px] h-[205px] sm:w-[248px] sm:h-[248px] overflow-hidden cursor-pointer shadow-2xl ${
              ringStyle === 'vinyl' ? 'rounded-full' : 'rounded-2xl'
            }`}
            style={{
              boxShadow: effectsActive
                ? '0 24px 60px rgba(0,0,0,0.55), 0 0 34px var(--boom-glow)'
                : '0 24px 60px rgba(0,0,0,0.55)',
              border: '1px solid var(--sw-border-strong)',
            }}
          >
            <CoverArt
              src={currentTrack.coverArtUrl}
              alt={currentTrack.title}
              rounded={ringStyle === 'vinyl' ? 'full' : 'none'}
              className="w-full h-full"
              iconSize={64}
            />
          </button>
        </div>

        {/* Title / Artist */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="text-center max-w-lg space-y-1"
        >
          <h2
            className="text-2xl sm:text-3xl font-extrabold tracking-tight truncate"
            style={{ color: 'var(--sw-text)' }}
          >
            {currentTrack.title}
          </h2>
          <p
            className="text-sm sm:text-base truncate"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {currentTrack.artist}
            {currentTrack.album ? ` · ${currentTrack.album}` : ''}
          </p>
        </div>
      </div>

      {/* Bottom Controls + Full-Width Waveform Canvas */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 px-5 md:px-10 pb-6 space-y-4"
      >
        {/* Bottom Waveform Visualiser */}
        <canvas
          ref={waveCanvasRef}
          aria-hidden="true"
          className="w-full h-14 sm:h-16 pointer-events-none"
        />

        {/* Seek Bar */}
        <div className="flex items-center gap-3 max-w-2xl mx-auto sw-slider-group">
          <span
            className="text-xs font-mono tabular-nums w-10 text-right"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {formatDuration(currentTime)}
          </span>
          <div className="relative flex-1 flex items-center h-4">
            <div
              className="w-full h-1.5 rounded-full overflow-hidden pointer-events-none"
              style={{ background: 'var(--sw-track-rail)' }}
            >
              <div
                style={{ width: `${progressPct}%`, background: 'var(--accent-primary)' }}
                className="h-full"
              />
            </div>
            <input
              type="range"
              aria-label="Seek track position"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="sw-slider absolute inset-0 w-full m-0"
            />
          </div>
          <span
            className="text-xs font-mono tabular-nums w-10"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {formatDuration(duration)}
          </span>
        </div>

        {/* Transport + Boom Boost Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 max-w-3xl mx-auto">
          {/* Left: Like & Download */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void toggleLike(currentTrack.id)}
              aria-label={currentTrack.isLiked ? 'Unlike' : 'Like'}
              style={{
                color: currentTrack.isLiked ? 'var(--accent-primary)' : 'var(--sw-text-secondary)',
              }}
              className="p-2.5 rounded-full hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
            >
              <Heart
                size={19}
                fill={currentTrack.isLiked ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={() => void downloadTrack(currentTrack)}
              aria-label="Download track"
              title="Download original audio file"
              style={{ color: 'var(--sw-text-secondary)' }}
              className="p-2.5 rounded-full hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
            >
              <Download size={18} />
            </button>
          </div>

          {/* Center: Transport */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              style={{ color: shuffle ? 'var(--accent-primary)' : 'var(--sw-text-secondary)' }}
              className="p-2 cursor-pointer"
            >
              <Shuffle size={18} />
            </button>
            <button
              type="button"
              onClick={() => void playPrevious()}
              aria-label="Previous"
              style={{ color: 'var(--sw-text)' }}
              className="p-2 cursor-pointer"
            >
              <SkipBack size={22} fill="currentColor" strokeWidth={0} />
            </button>
            <button
              type="button"
              onClick={() => void togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--sw-accent-contrast)',
              }}
              className="w-12 h-12 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-lg"
            >
              {isPlaying ? (
                <Pause size={22} fill="currentColor" strokeWidth={0} />
              ) : (
                <Play size={22} fill="currentColor" strokeWidth={0} className="ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void playNext()}
              aria-label="Next"
              style={{ color: 'var(--sw-text)' }}
              className="p-2 cursor-pointer"
            >
              <SkipForward size={22} fill="currentColor" strokeWidth={0} />
            </button>
            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat: ${repeatMode}`}
              style={{
                color: repeatMode !== 'off' ? 'var(--accent-primary)' : 'var(--sw-text-secondary)',
              }}
              className="p-2 cursor-pointer"
            >
              {repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
            </button>
          </div>

          {/* Right: Boom Trigger + Intensity Selector + Beat Sync */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBoomButton}
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--sw-accent-contrast)',
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-bold hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Zap size={13} fill="currentColor" strokeWidth={0} />
              <span>Boom</span>
            </button>

            <div
              className="hidden sm:flex items-center p-0.5 rounded-full"
              style={{
                background: 'var(--sw-surface-subtle)',
                border: '1px solid var(--sw-border)',
              }}
            >
              {INTENSITY_OPTIONS.map((opt) => {
                const active = boomIntensity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setBoomIntensity(opt.value)}
                    style={{
                      background: active ? 'var(--sw-cta-bg)' : 'transparent',
                      color: active ? 'var(--sw-cta-text)' : 'var(--sw-text-secondary)',
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleBeatSync}
              aria-label={beatSyncEnabled ? 'Disable Beat Sync' : 'Enable Beat Sync'}
              title={`Beat Sync Effects: ${beatSyncEnabled ? 'On' : 'Off'}`}
              style={{
                color: beatSyncEnabled ? 'var(--accent-primary)' : 'var(--sw-text-muted)',
              }}
              className="p-2 rounded-full hover:bg-[var(--sw-surface-subtle)] cursor-pointer"
            >
              <Activity size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
