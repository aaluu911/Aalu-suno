import {
  Heart,
  ListMusic,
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
import { CoverArt } from './CoverArt';

interface BottomPlayerProps {
  onNavigate: (route: RouteView) => void;
}

export function BottomPlayer({ onNavigate }: BottomPlayerProps) {
  const { toggleLike } = useLibrary();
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
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    toggleRightPanelTab,
  } = usePlayer();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const volumePct = effectiveVolume * 100;
  const shouldMarquee = Boolean(currentTrack && currentTrack.title.length > 22);

  return (
    <footer
      aria-label="Audio player"
      className="relative h-[76px] md:h-[86px] bg-black px-3 md:px-4 flex items-center justify-between gap-3 shrink-0 select-none border-t border-white/[0.06] md:border-t-0"
    >
      {/* Mobile subtle playback progress bar */}
      <div className="md:hidden absolute top-0 left-0 right-0 h-[2px] bg-white/10 pointer-events-none">
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full bg-[#1DB954] transition-[width] duration-150"
        />
      </div>

      {/* Left: Track artwork, scrolling title, artist, like button */}
      <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none md:w-[30%] md:max-w-[360px]">
        {currentTrack ? (
          <>
            <button
              type="button"
              onClick={() => toggleRightPanelTab('nowPlaying')}
              className="shrink-0 cursor-pointer rounded overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954]"
              title="Toggle Now Playing"
            >
              <CoverArt
                src={currentTrack.coverArtUrl}
                alt={currentTrack.title}
                className="w-12 h-12 md:w-14 md:h-14"
                iconSize={20}
              />
            </button>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="overflow-hidden">
                <p
                  className={`text-sm font-medium text-white ${
                    shouldMarquee ? 'sw-marquee-active' : 'truncate'
                  }`}
                >
                  {currentTrack.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'artist', name: currentTrack.artist })}
                className="block text-xs text-[#B3B3B3] hover:text-white hover:underline truncate max-w-full cursor-pointer text-left"
              >
                {currentTrack.artist}
              </button>
            </div>
            <button
              type="button"
              onClick={() => void toggleLike(currentTrack.id)}
              aria-label={currentTrack.isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              className={`p-2 rounded-full transition-colors cursor-pointer shrink-0 ${
                currentTrack.isLiked
                  ? 'text-[#1DB954] hover:text-[#1ed760]'
                  : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              <Heart
                size={17}
                fill={currentTrack.isLiked ? 'currentColor' : 'none'}
                strokeWidth={2}
              />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3 text-[#727272]">
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-md bg-[#181818] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#B3B3B3] truncate">No track selected</p>
              <p className="text-xs text-[#727272] truncate">Upload or choose a song</p>
            </div>
          </div>
        )}
      </div>

      {/* Center: Playback controls + interactive seek bar */}
      <div className="flex flex-col items-center justify-center gap-1.5 flex-none md:flex-1 md:max-w-[600px]">
        <div className="flex items-center gap-3 md:gap-5">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            title="Shuffle (S)"
            className={`hidden md:flex relative items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
              shuffle ? 'text-[#1DB954] hover:text-[#1ed760]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Shuffle size={17} />
            {shuffle && (
              <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-[#1DB954]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void playPrevious()}
            aria-label="Previous track"
            title="Previous"
            disabled={!currentTrack}
            className="text-[#B3B3B3] hover:text-white disabled:opacity-40 transition-colors cursor-pointer p-1"
          >
            <SkipBack size={20} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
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
            className="text-[#B3B3B3] hover:text-white disabled:opacity-40 transition-colors cursor-pointer p-1"
          >
            <SkipForward size={20} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            aria-label={`Repeat mode: ${repeatMode}`}
            title={`Repeat: ${repeatMode}`}
            className={`hidden md:flex relative items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
              repeatMode !== 'off'
                ? 'text-[#1DB954] hover:text-[#1ed760]'
                : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 size={17} /> : <Repeat size={17} />}
            {repeatMode !== 'off' && (
              <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-[#1DB954]" />
            )}
          </button>
        </div>

        {/* Seek bar (desktop) */}
        <div className="hidden md:flex items-center gap-2.5 w-full sw-slider-group group">
          <span className="text-[11px] font-mono tabular-nums text-[#B3B3B3] w-9 text-right">
            {formatDuration(currentTime)}
          </span>
          <div className="relative flex-1 flex items-center h-4">
            <div className="w-full h-1 rounded-full bg-[#4d4d4d] overflow-hidden pointer-events-none">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-white group-hover:bg-[#1DB954] transition-colors"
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
          <span className="text-[11px] font-mono tabular-nums text-[#B3B3B3] w-9">
            {formatDuration(duration)}
          </span>
        </div>
      </div>

      {/* Right: Now Playing toggle, Queue toggle, Mute, Volume slider */}
      <div className="hidden md:flex items-center justify-end gap-2 w-[30%] max-w-[360px]">
        <button
          type="button"
          onClick={() => toggleRightPanelTab('nowPlaying')}
          aria-label="Now Playing panel"
          title="Now Playing"
          className={`p-2 rounded-full transition-colors cursor-pointer ${
            rightPanelOpen && rightPanelTab === 'nowPlaying'
              ? 'text-[#1DB954]'
              : 'text-[#B3B3B3] hover:text-white'
          }`}
        >
          <PanelRightOpen size={17} />
        </button>

        <button
          type="button"
          onClick={() => toggleRightPanelTab('queue')}
          aria-label="Queue panel"
          title="Queue"
          className={`p-2 rounded-full transition-colors cursor-pointer ${
            rightPanelOpen && rightPanelTab === 'queue'
              ? 'text-[#1DB954]'
              : 'text-[#B3B3B3] hover:text-white'
          }`}
        >
          <ListMusic size={18} />
        </button>

        <div className="flex items-center gap-1.5 w-32 sw-slider-group group">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
            title="Mute (M)"
            className="p-1.5 text-[#B3B3B3] hover:text-white transition-colors cursor-pointer shrink-0"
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
            <div className="w-full h-1 rounded-full bg-[#4d4d4d] overflow-hidden pointer-events-none">
              <div
                style={{ width: `${volumePct}%` }}
                className="h-full bg-white group-hover:bg-[#1DB954] transition-colors"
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
