import {
  Activity,
  Download,
  Heart,
  ListMusic,
  Maximize2,
  PanelRightOpen,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { RouteView } from '../types/music';
import { formatDuration } from '../utils/format';
import { CircularBrandLogo } from './CircularBrandLogo';
import { CoverArt } from './CoverArt';

interface BottomPlayerProps {
  onNavigate: (route: RouteView) => void;
}

export function BottomPlayer({ onNavigate }: BottomPlayerProps) {
  const { toggleLike, downloadTrack } = useLibrary();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    rightPanelOpen,
    rightPanelTab,
    beatSyncEnabled,
    effectsActive,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleRightPanelTab,
    toggleBeatSync,
    openBoomOverlay,
  } = usePlayer();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const volumePct = effectiveVolume * 100;
  const shouldMarquee = Boolean(currentTrack && currentTrack.title.length > 22);

  return (
    <footer
      aria-label="Audio player"
      className="sw-player-surface relative h-[76px] md:h-[86px] px-3 md:px-4 flex items-center justify-between gap-3 shrink-0 select-none"
    >
      {/* Mobile subtle playback progress bar */}
      <div
        className="md:hidden absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
        style={{ background: 'var(--sw-track-rail)' }}
      >
        <div
          style={{ width: `${progressPct}%`, background: 'var(--sw-accent)' }}
          className="h-full transition-[width] duration-150"
        />
      </div>

      {/* Left: Track artwork, scrolling title, artist, like + download buttons */}
      <div className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1 md:flex-none md:w-[32%] md:max-w-[380px]">
        {currentTrack ? (
          <>
            <button
              type="button"
              onClick={openBoomOverlay}
              className={`group relative shrink-0 cursor-pointer overflow-hidden ${
                currentTrack.coverArtUrl ? 'rounded-md' : 'rounded-full'
              } ${effectsActive && isPlaying ? 'sw-boom-art' : ''}`}
              style={
                effectsActive && isPlaying && currentTrack.coverArtUrl
                  ? {
                      boxShadow:
                        '0 0 calc(8px + var(--sw-live-bass, 0) * 18px) var(--boom-glow)',
                    }
                  : undefined
              }
              aria-label={`Open expanded Boom View for ${currentTrack.title}`}
              title="Open expanded Boom View"
            >
              {currentTrack.coverArtUrl ? (
                <CoverArt
                  src={currentTrack.coverArtUrl}
                  alt={currentTrack.title}
                  className="w-12 h-12 md:w-14 md:h-14"
                  iconSize={20}
                />
              ) : (
                <CircularBrandLogo
                  className="w-12 h-12 md:w-14 md:h-14"
                  alt={currentTrack.title}
                  accentRing={isPlaying}
                  glowActive={effectsActive && isPlaying}
                />
              )}
              <span
                className={`absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity ${
                  currentTrack.coverArtUrl ? 'rounded-md' : 'rounded-full'
                }`}
              >
                <Maximize2 size={15} />
              </span>
            </button>
            <div className="min-w-0 flex-1 overflow-hidden">
              <button
                type="button"
                onClick={openBoomOverlay}
                title="Open expanded Boom View"
                className="block max-w-full overflow-hidden text-left hover:underline cursor-pointer"
              >
                <p
                  className={`text-sm font-medium ${
                    shouldMarquee ? 'sw-marquee-active' : 'truncate'
                  }`}
                  style={{ color: 'var(--sw-text)' }}
                >
                  {currentTrack.title}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'artist', name: currentTrack.artist })}
                style={{ color: 'var(--sw-text-secondary)' }}
                className="block text-xs hover:underline truncate max-w-full cursor-pointer text-left"
              >
                {currentTrack.artist}
              </button>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => void toggleLike(currentTrack.id)}
                aria-label={currentTrack.isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                title={currentTrack.isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                style={{
                  color: currentTrack.isLiked
                    ? 'var(--sw-accent)'
                    : 'var(--sw-text-secondary)',
                }}
                className="p-2 rounded-full hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
              >
                <Heart
                  size={17}
                  fill={currentTrack.isLiked ? 'currentColor' : 'none'}
                  strokeWidth={2}
                />
              </button>

              <button
                type="button"
                onClick={() => void downloadTrack(currentTrack)}
                aria-label={`Download ${currentTrack.title}`}
                title="Download original audio file"
                style={{ color: 'var(--sw-text-secondary)' }}
                className="hidden sm:flex p-2 rounded-full hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer"
              >
                <Download size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <CircularBrandLogo
              className="w-12 h-12 md:w-14 md:h-14"
              alt="aaluusync player emblem"
            />
            <div className="min-w-0">
              <p
                className="text-sm font-medium truncate"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                No track playing
              </p>
              <p
                className="text-xs truncate"
                style={{ color: 'var(--sw-text-muted)' }}
              >
                Upload a song to listen
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Center: Playback controls + interactive seek bar */}
      <div className="flex flex-col items-center justify-center gap-1.5 flex-none md:flex-1 md:max-w-[580px]">
        <div className="flex items-center gap-3 md:gap-5">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            title="Shuffle (S)"
            style={{
              color: shuffle ? 'var(--sw-accent)' : 'var(--sw-text-secondary)',
            }}
            className="hidden md:flex relative items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer"
          >
            <Shuffle size={17} />
            {shuffle && (
              <span
                className="absolute -bottom-0.5 w-1 h-1 rounded-full"
                style={{ background: 'var(--sw-accent)' }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => void playPrevious()}
            aria-label="Previous track"
            title="Previous"
            disabled={!currentTrack}
            style={{ color: 'var(--sw-text-secondary)' }}
            className="disabled:opacity-35 transition-colors cursor-pointer p-1 hover:opacity-100"
          >
            <SkipBack size={20} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            disabled={!currentTrack}
            style={{
              background: 'var(--sw-cta-bg)',
              color: 'var(--sw-cta-text)',
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 transition-transform cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <Pause size={18} fill="currentColor" strokeWidth={0} />
            ) : (
              <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void playNext()}
            aria-label="Next track"
            title="Next"
            disabled={!currentTrack}
            style={{ color: 'var(--sw-text-secondary)' }}
            className="disabled:opacity-35 transition-colors cursor-pointer p-1 hover:opacity-100"
          >
            <SkipForward size={20} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            aria-label={`Repeat mode: ${repeatMode}`}
            title={`Repeat: ${repeatMode}`}
            style={{
              color: repeatMode !== 'off' ? 'var(--sw-accent)' : 'var(--sw-text-secondary)',
            }}
            className="hidden md:flex relative items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer"
          >
            {repeatMode === 'one' ? <Repeat1 size={17} /> : <Repeat size={17} />}
            {repeatMode !== 'off' && (
              <span
                className="absolute -bottom-0.5 w-1 h-1 rounded-full"
                style={{ background: 'var(--sw-accent)' }}
              />
            )}
          </button>
        </div>

        {/* Seek bar (desktop) */}
        <div className="hidden md:flex items-center gap-2.5 w-full sw-slider-group">
          <span
            className="text-[11px] font-mono tabular-nums w-9 text-right"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {formatDuration(currentTime)}
          </span>
          <div className="relative flex-1 flex items-center h-4">
            <div
              className="w-full h-1 rounded-full overflow-hidden pointer-events-none"
              style={{ background: 'var(--sw-track-rail)' }}
            >
              <div
                style={{ width: `${progressPct}%` }}
                className="sw-slider-fill h-full"
              />
            </div>
            <input
              type="range"
              aria-label="Seek track position"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              disabled={!currentTrack}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="sw-slider absolute inset-0 w-full m-0 disabled:cursor-not-allowed"
            />
          </div>
          <span
            className="text-[11px] font-mono tabular-nums w-9"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {formatDuration(duration)}
          </span>
        </div>
      </div>

      {/* Right: Beat Sync toggle, Now Playing toggle, Queue toggle, Mute, Volume slider */}
      <div className="hidden md:flex items-center justify-end gap-1.5 w-[28%] max-w-[340px]">
        <button
          type="button"
          onClick={toggleBeatSync}
          aria-pressed={beatSyncEnabled}
          aria-label={`Beat Sync Effects: ${beatSyncEnabled ? 'On' : 'Off'}`}
          title={`Beat Sync Effects: ${beatSyncEnabled ? 'On' : 'Off'}`}
          style={{
            color: beatSyncEnabled
              ? 'var(--accent-primary)'
              : 'var(--sw-text-secondary)',
            background: beatSyncEnabled ? 'var(--sw-accent-soft)' : 'transparent',
          }}
          className="p-2 rounded-full transition-colors cursor-pointer"
        >
          <Activity size={17} />
        </button>

        <button
          type="button"
          onClick={() => toggleRightPanelTab('nowPlaying')}
          aria-label="Now Playing panel"
          title="Now Playing"
          style={{
            color:
              rightPanelOpen && rightPanelTab === 'nowPlaying'
                ? 'var(--sw-accent)'
                : 'var(--sw-text-secondary)',
          }}
          className="p-2 rounded-full transition-colors cursor-pointer"
        >
          <PanelRightOpen size={17} />
        </button>

        <button
          type="button"
          onClick={() => toggleRightPanelTab('queue')}
          aria-label="Queue panel"
          title="Queue"
          style={{
            color:
              rightPanelOpen && rightPanelTab === 'queue'
                ? 'var(--sw-accent)'
                : 'var(--sw-text-secondary)',
          }}
          className="p-2 rounded-full transition-colors cursor-pointer"
        >
          <ListMusic size={18} />
        </button>

        <div className="flex items-center gap-1.5 w-32 sw-slider-group">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
            title="Mute (M)"
            style={{ color: 'var(--sw-text-secondary)' }}
            className="p-1.5 transition-colors cursor-pointer shrink-0"
          >
            {isMuted || volume === 0 ? (
              <VolumeX size={18} />
            ) : volume < 0.5 ? (
              <Volume1 size={18} />
            ) : (
              <Volume2 size={18} />
            )}
          </button>

          <div className="relative flex-1 flex items-center h-4">
            <div
              className="w-full h-1 rounded-full overflow-hidden pointer-events-none"
              style={{ background: 'var(--sw-track-rail)' }}
            >
              <div
                style={{ width: `${volumePct}%` }}
                className="sw-slider-fill h-full"
              />
            </div>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.01}
              value={effectiveVolume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="sw-slider absolute inset-0 w-full m-0"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
