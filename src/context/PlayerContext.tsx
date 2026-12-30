import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { getAudioBlob, loadPreferences, savePreferences } from '../db/database';
import { useAudioAnalyser, type AnalyserFrameData } from '../hooks/useAudioAnalyser';
import type {
  BoomIntensity,
  PlaybackPreferences,
  RepeatMode,
  RightPanelTab,
  Track,
} from '../types/music';
import { useLibrary } from './LibraryContext';

interface PlayerContextValue {
  currentTrack: Track | null;
  currentTrackId: string | null;
  queueIds: string[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  sidebarWidth: number;
  sidebarCollapsed: boolean;
  beatSyncEnabled: boolean;
  boomIntensity: BoomIntensity;
  prefersReducedMotion: boolean;
  effectsActive: boolean;
  bassLevel: number;
  isBoomHit: boolean;
  boomOverlayOpen: boolean;
  analyserDataRef: MutableRefObject<AnalyserFrameData>;
  playTrack: (trackId: string, contextQueueIds?: string[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  addToQueue: (trackId: string) => void;
  playNextInQueue: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearUpcomingQueue: () => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  toggleRightPanelTab: (tab: RightPanelTab) => void;
  setSidebarWidth: (width: number) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setBeatSyncEnabled: (enabled: boolean) => void;
  toggleBeatSync: () => void;
  setBoomIntensity: (intensity: BoomIntensity) => void;
  openBoomOverlay: () => void;
  closeBoomOverlay: () => void;
  toggleBoomOverlay: () => void;
  triggerBoom: () => void;
  handleTrackDeleted: (trackId: string) => void;
  resetPlayer: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

function shuffleArray(ids: string[], keepFirstId?: string): string[] {
  const rest = keepFirstId ? ids.filter((id) => id !== keepFirstId) : [...ids];
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return keepFirstId ? [keepFirstId, ...rest] : rest;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { tracks, getTrackById, recordTrackPlay, showToast } = useLibrary();

  const initialPrefs = useMemo<PlaybackPreferences>(() => loadPreferences(), []);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(initialPrefs.lastTrackId);
  const [queueIds, setQueueIds] = useState<string[]>(initialPrefs.lastQueueIds);
  const [originalQueueIds, setOriginalQueueIds] = useState<string[]>(initialPrefs.lastQueueIds);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialPrefs.volume);
  const [isMuted, setIsMuted] = useState(initialPrefs.isMuted);
  const [shuffle, setShuffle] = useState(initialPrefs.shuffle);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(initialPrefs.repeatMode);
  const [rightPanelOpen, setRightPanelOpen] = useState(initialPrefs.rightPanelOpen);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>(initialPrefs.rightPanelTab);
  const [sidebarWidth, setSidebarWidthState] = useState(initialPrefs.sidebarWidth);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(initialPrefs.sidebarCollapsed);
  const [beatSyncEnabled, setBeatSyncEnabledState] = useState<boolean>(
    initialPrefs.beatSyncEnabled ?? true
  );
  const [boomIntensity, setBoomIntensityState] = useState<BoomIntensity>(
    initialPrefs.boomIntensity ?? 'subtle'
  );
  const [boomOverlayOpen, setBoomOverlayOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentBlobUrlRef = useRef<string | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);
  const previousVolumeRef = useRef<number>(initialPrefs.volume > 0 ? initialPrefs.volume : 0.78);
  const hasCountedPlayRef = useRef<string | null>(null);

  const {
    analyserDataRef,
    prefersReducedMotion,
    effectsActive,
    bassLevel,
    isBoomHit,
    resumeContext,
    triggerBoomPulse,
  } = useAudioAnalyser({
    audioRef,
    isPlaying,
    beatSyncEnabled,
    boomIntensity,
  });

  // Latest state refs for event listeners
  const queueIdsRef = useRef(queueIds);
  const currentTrackIdRef = useRef(currentTrackId);
  const repeatModeRef = useRef(repeatMode);
  const shuffleRef = useRef(shuffle);
  const tracksRef = useRef(tracks);

  useEffect(() => {
    queueIdsRef.current = queueIds;
  }, [queueIds]);
  useEffect(() => {
    currentTrackIdRef.current = currentTrackId;
  }, [currentTrackId]);
  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);
  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  const currentTrack = useMemo(
    () => (currentTrackId ? getTrackById(currentTrackId) ?? null : null),
    [currentTrackId, getTrackById]
  );

  // Restore last track metadata when library finishes loading, or cleanly clear when empty
  useEffect(() => {
    if (tracks.length === 0) {
      if (currentTrackId !== null || loadedTrackIdRef.current !== null || queueIds.length > 0) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.removeAttribute('src');
        }
        if (currentBlobUrlRef.current) {
          URL.revokeObjectURL(currentBlobUrlRef.current);
          currentBlobUrlRef.current = null;
        }
        loadedTrackIdRef.current = null;
        setCurrentTrackId(null);
        setQueueIds([]);
        setOriginalQueueIds([]);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        setBoomOverlayOpen(false);
      }
      return;
    }

    if (currentTrackId && !tracks.some((t) => t.id === currentTrackId)) {
      setCurrentTrackId(tracks[0].id);
      setDuration(tracks[0].duration);
    } else if (!currentTrackId) {
      setCurrentTrackId(tracks[0].id);
      setDuration(tracks[0].duration);
      if (queueIds.length === 0) {
        const ids = tracks.map((t) => t.id);
        setQueueIds(ids);
        setOriginalQueueIds(ids);
      }
    } else {
      const match = tracks.find((t) => t.id === currentTrackId);
      if (match && duration === 0) {
        setDuration(match.duration);
      }
    }
  }, [currentTrackId, duration, queueIds.length, tracks]);

  // Persist preferences to localStorage
  useEffect(() => {
    savePreferences({
      volume,
      isMuted,
      shuffle,
      repeatMode,
      lastTrackId: currentTrackId,
      lastQueueIds: queueIds.slice(0, 100),
      rightPanelOpen,
      rightPanelTab,
      sidebarWidth,
      sidebarCollapsed,
      beatSyncEnabled,
      boomIntensity,
    });
  }, [
    volume,
    isMuted,
    shuffle,
    repeatMode,
    currentTrackId,
    queueIds,
    rightPanelOpen,
    rightPanelTab,
    sidebarWidth,
    sidebarCollapsed,
    beatSyncEnabled,
    boomIntensity,
  ]);

  const revokeCurrentBlobUrl = useCallback(() => {
    if (currentBlobUrlRef.current) {
      URL.revokeObjectURL(currentBlobUrlRef.current);
      currentBlobUrlRef.current = null;
    }
  }, []);

  const ensureAudioElement = useCallback((): HTMLAudioElement => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const loadAudioSource = useCallback(
    async (trackId: string): Promise<boolean> => {
      const audio = ensureAudioElement();
      if (loadedTrackIdRef.current === trackId && currentBlobUrlRef.current) {
        return true;
      }

      const blob = await getAudioBlob(trackId);
      if (!blob) {
        showToast('Audio file could not be loaded from local storage.', 'error');
        return false;
      }

      revokeCurrentBlobUrl();
      const nextUrl = URL.createObjectURL(blob);
      currentBlobUrlRef.current = nextUrl;
      loadedTrackIdRef.current = trackId;
      audio.src = nextUrl;
      audio.load();
      return true;
    },
    [ensureAudioElement, revokeCurrentBlobUrl, showToast]
  );

  const playTrack = useCallback(
    async (trackId: string, contextQueueIds?: string[]) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target) return;

      if (contextQueueIds && contextQueueIds.length > 0) {
        setOriginalQueueIds(contextQueueIds);
        if (shuffleRef.current) {
          setQueueIds(shuffleArray(contextQueueIds, trackId));
        } else {
          setQueueIds(contextQueueIds);
        }
      } else if (!queueIdsRef.current.includes(trackId)) {
        const nextIds = [trackId, ...queueIdsRef.current];
        setOriginalQueueIds(nextIds);
        setQueueIds(nextIds);
      }

      const isSameTrack = loadedTrackIdRef.current === trackId;
      setCurrentTrackId(trackId);
      setDuration(target.duration);

      if (!isSameTrack) {
        setCurrentTime(0);
        hasCountedPlayRef.current = null;
      }

      const loaded = await loadAudioSource(trackId);
      if (!loaded) {
        setIsPlaying(false);
        return;
      }

      const audio = ensureAudioElement();
      audio.volume = isMuted ? 0 : volume;
      await resumeContext();

      try {
        await audio.play();
        setIsPlaying(true);
        if (hasCountedPlayRef.current !== trackId) {
          hasCountedPlayRef.current = trackId;
          void recordTrackPlay(trackId);
        }
      } catch (err) {
        console.warn('Playback blocked or interrupted:', err);
        setIsPlaying(false);
      }
    },
    [ensureAudioElement, isMuted, loadAudioSource, recordTrackPlay, resumeContext, volume]
  );

  const playNext = useCallback(async () => {
    const q = queueIdsRef.current;
    if (q.length === 0) return;

    const currentId = currentTrackIdRef.current;
    const idx = currentId ? q.indexOf(currentId) : -1;

    if (idx < q.length - 1) {
      await playTrack(q[idx + 1]);
    } else if (repeatModeRef.current === 'all') {
      await playTrack(q[0]);
    } else {
      const audio = ensureAudioElement();
      audio.pause();
      audio.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    }
  }, [ensureAudioElement, playTrack]);

  const playPrevious = useCallback(async () => {
    const audio = ensureAudioElement();
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const q = queueIdsRef.current;
    if (q.length === 0) return;
    const currentId = currentTrackIdRef.current;
    const idx = currentId ? q.indexOf(currentId) : -1;

    if (idx > 0) {
      await playTrack(q[idx - 1]);
    } else if (repeatModeRef.current === 'all') {
      await playTrack(q[q.length - 1]);
    } else {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
  }, [ensureAudioElement, playTrack]);

  const togglePlayPause = useCallback(async () => {
    const audio = ensureAudioElement();
    if (!currentTrackIdRef.current) {
      if (tracksRef.current.length > 0) {
        await playTrack(
          tracksRef.current[0].id,
          tracksRef.current.map((t) => t.id)
        );
      }
      return;
    }

    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const loaded = await loadAudioSource(currentTrackIdRef.current);
    if (!loaded) return;

    audio.volume = isMuted ? 0 : volume;
    await resumeContext();
    try {
      await audio.play();
      setIsPlaying(true);
      if (hasCountedPlayRef.current !== currentTrackIdRef.current) {
        hasCountedPlayRef.current = currentTrackIdRef.current;
        void recordTrackPlay(currentTrackIdRef.current);
      }
    } catch {
      setIsPlaying(false);
    }
  }, [ensureAudioElement, isMuted, loadAudioSource, playTrack, recordTrackPlay, resumeContext, volume]);

  const seekTo = useCallback(
    (seconds: number) => {
      const audio = ensureAudioElement();
      const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
      const clamped = Math.max(0, Math.min(maxDur, seconds));
      if (loadedTrackIdRef.current) {
        audio.currentTime = clamped;
      }
      setCurrentTime(clamped);
    },
    [duration, ensureAudioElement]
  );

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolumeState(clamped);
    if (clamped > 0) {
      previousVolumeRef.current = clamped;
      setIsMuted(false);
    } else {
      setIsMuted(true);
    }
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audio = ensureAudioElement();
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        if (volume > 0) previousVolumeRef.current = volume;
        audio.volume = 0;
      } else {
        const restore = previousVolumeRef.current > 0 ? previousVolumeRef.current : 0.7;
        setVolumeState(restore);
        audio.volume = restore;
      }
      return next;
    });
  }, [ensureAudioElement, volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      const currentId = currentTrackIdRef.current;
      if (next) {
        const base =
          queueIdsRef.current.length > 0
            ? queueIdsRef.current
            : tracksRef.current.map((t) => t.id);
        setQueueIds(shuffleArray(base, currentId ?? undefined));
      } else if (originalQueueIds.length > 0) {
        setQueueIds(originalQueueIds);
      }
      return next;
    });
  }, [originalQueueIds]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  }, []);

  const addToQueue = useCallback(
    (trackId: string) => {
      const track = getTrackById(trackId);
      if (!track) return;
      setQueueIds((prev) => [...prev, trackId]);
      setOriginalQueueIds((prev) => [...prev, trackId]);
      showToast(`Added "${track.title}" to queue.`);
    },
    [getTrackById, showToast]
  );

  const playNextInQueue = useCallback(
    (trackId: string) => {
      const track = getTrackById(trackId);
      if (!track) return;
      setQueueIds((prev) => {
        const currentIdx = currentTrackIdRef.current ? prev.indexOf(currentTrackIdRef.current) : -1;
        const copy = [...prev];
        copy.splice(currentIdx + 1, 0, trackId);
        return copy;
      });
      showToast(`"${track.title}" will play next.`);
    },
    [getTrackById, showToast]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueueIds((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const moveQueueItem = useCallback((fromIndex: number, toIndex: number) => {
    setQueueIds((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const clearUpcomingQueue = useCallback(() => {
    const currentId = currentTrackIdRef.current;
    setQueueIds(currentId ? [currentId] : []);
    setOriginalQueueIds(currentId ? [currentId] : []);
  }, []);

  const toggleRightPanelTab = useCallback(
    (tab: RightPanelTab) => {
      if (rightPanelOpen && rightPanelTab === tab) {
        setRightPanelOpen(false);
      } else {
        setRightPanelTab(tab);
        setRightPanelOpen(true);
      }
    },
    [rightPanelOpen, rightPanelTab]
  );

  const setSidebarWidth = useCallback((width: number) => {
    setSidebarWidthState(Math.max(220, Math.min(380, width)));
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
  }, []);

  const setBeatSyncEnabled = useCallback((enabled: boolean) => {
    setBeatSyncEnabledState(enabled);
  }, []);

  const toggleBeatSync = useCallback(() => {
    setBeatSyncEnabledState((prev) => !prev);
  }, []);

  const setBoomIntensity = useCallback((intensity: BoomIntensity) => {
    setBoomIntensityState(intensity);
  }, []);

  const openBoomOverlay = useCallback(() => {
    if (currentTrackIdRef.current) {
      setBoomOverlayOpen(true);
    }
  }, []);

  const closeBoomOverlay = useCallback(() => {
    setBoomOverlayOpen(false);
  }, []);

  const toggleBoomOverlay = useCallback(() => {
    if (!currentTrackIdRef.current) return;
    setBoomOverlayOpen((prev) => !prev);
  }, []);

  const triggerBoom = useCallback(() => {
    ensureAudioElement();
    triggerBoomPulse();
  }, [ensureAudioElement, triggerBoomPulse]);

  const handleTrackDeleted = useCallback(
    (trackId: string) => {
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      setOriginalQueueIds((prev) => prev.filter((id) => id !== trackId));
      if (currentTrackIdRef.current === trackId) {
        const audio = ensureAudioElement();
        audio.pause();
        audio.removeAttribute('src');
        revokeCurrentBlobUrl();
        loadedTrackIdRef.current = null;
        setCurrentTrackId(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        setBoomOverlayOpen(false);
      }
    },
    [ensureAudioElement, revokeCurrentBlobUrl]
  );

  const resetPlayer = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    revokeCurrentBlobUrl();
    loadedTrackIdRef.current = null;
    setCurrentTrackId(null);
    setQueueIds([]);
    setOriginalQueueIds([]);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBoomOverlayOpen(false);
  }, [revokeCurrentBlobUrl]);

  // Wire single HTMLAudioElement events once
  useEffect(() => {
    const audio = ensureAudioElement();
    audio.volume = isMuted ? 0 : volume;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (repeatModeRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play().catch(() => setIsPlaying(false));
      } else {
        void playNext();
      }
    };
    const onError = () => {
      if (loadedTrackIdRef.current) {
        setIsPlaying(false);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
      revokeCurrentBlobUrl();
    };
  }, [revokeCurrentBlobUrl]);

  // Media Session API integration
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    if (!currentTrack) {
      navigator.mediaSession.metadata = null;
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.coverArtUrl
          ? [{ src: currentTrack.coverArtUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
    } catch {
      // Ignore MediaMetadata issues
    }

    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
      ['play', () => void togglePlayPause()],
      ['pause', () => void togglePlayPause()],
      ['previoustrack', () => void playPrevious()],
      ['nexttrack', () => void playNext()],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seekTo(details.seekTime);
        },
      ],
    ];

    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported action
      }
    }
  }, [currentTrack, playNext, playPrevious, seekTo, togglePlayPause]);

  // Global keyboard shortcuts when not typing in an input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.code) {
        case 'Space':
          event.preventDefault();
          void togglePlayPause();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          seekTo(currentTime - 5);
          break;
        case 'ArrowRight':
          event.preventDefault();
          seekTo(currentTime + 5);
          break;
        case 'ArrowUp':
          event.preventDefault();
          setVolume((isMuted ? 0 : volume) + 0.05);
          break;
        case 'ArrowDown':
          event.preventDefault();
          setVolume((isMuted ? 0 : volume) - 0.05);
          break;
        case 'KeyM':
          toggleMute();
          break;
        case 'KeyS':
          toggleShuffle();
          break;
        case 'Escape':
          setBoomOverlayOpen(false);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime, isMuted, seekTo, setVolume, toggleMute, togglePlayPause, toggleShuffle, volume]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      currentTrackId,
      queueIds,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      rightPanelOpen,
      rightPanelTab,
      sidebarWidth,
      sidebarCollapsed,
      beatSyncEnabled,
      boomIntensity,
      prefersReducedMotion,
      effectsActive,
      bassLevel,
      isBoomHit,
      boomOverlayOpen,
      analyserDataRef,
      playTrack,
      togglePlayPause,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
      setRightPanelOpen,
      setRightPanelTab,
      toggleRightPanelTab,
      setSidebarWidth,
      setSidebarCollapsed,
      setBeatSyncEnabled,
      toggleBeatSync,
      setBoomIntensity,
      openBoomOverlay,
      closeBoomOverlay,
      toggleBoomOverlay,
      triggerBoom,
      handleTrackDeleted,
      resetPlayer,
    }),
    [
      currentTrack,
      currentTrackId,
      queueIds,
      isPlaying,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      rightPanelOpen,
      rightPanelTab,
      sidebarWidth,
      sidebarCollapsed,
      beatSyncEnabled,
      boomIntensity,
      prefersReducedMotion,
      effectsActive,
      bassLevel,
      isBoomHit,
      boomOverlayOpen,
      analyserDataRef,
      playTrack,
      togglePlayPause,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
      toggleRightPanelTab,
      setSidebarWidth,
      setSidebarCollapsed,
      setBeatSyncEnabled,
      toggleBeatSync,
      setBoomIntensity,
      openBoomOverlay,
      closeBoomOverlay,
      toggleBoomOverlay,
      triggerBoom,
      handleTrackDeleted,
      resetPlayer,
    ]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayer must be used within PlayerProvider');
  }
  return ctx;
}
