import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { BoomIntensity } from '../types/music';

interface AudioGraphNodes {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  lowshelf: BiquadFilterNode;
  analyser: AnalyserNode;
  compressor: DynamicsCompressorNode;
}

export interface AnalyserFrameData {
  freqData: Uint8Array<ArrayBuffer>;
  bassLevel: number;
  isBoomHit: boolean;
  boomEnergy: number;
  barLevels: [number, number, number];
}

// WeakMap guarantees createMediaElementSource is called AT MOST ONCE per HTMLAudioElement
// even across React StrictMode double mounts and re-renders.
const AUDIO_GRAPH_CACHE = new WeakMap<HTMLAudioElement, AudioGraphNodes>();

function getOrCreateAudioGraph(audio: HTMLAudioElement): AudioGraphNodes | null {
  const cached = AUDIO_GRAPH_CACHE.get(audio);
  if (cached) return cached;

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return null;

    const ctx = new AudioCtxCtor();
    const source = ctx.createMediaElementSource(audio);

    const lowshelf = ctx.createBiquadFilter();
    lowshelf.type = 'lowshelf';
    lowshelf.frequency.value = 90;
    lowshelf.gain.value = 0;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.16;

    // Audio routing: source -> lowshelf (90Hz punch) -> analyser -> compressor -> destination
    source.connect(lowshelf);
    lowshelf.connect(analyser);
    analyser.connect(compressor);
    compressor.connect(ctx.destination);

    const nodes: AudioGraphNodes = {
      ctx,
      source,
      lowshelf,
      analyser,
      compressor,
    };
    AUDIO_GRAPH_CACHE.set(audio, nodes);
    return nodes;
  } catch (err) {
    console.warn('Web Audio API analyser unavailable:', err);
    return null;
  }
}

function getIntensityMultiplier(intensity: BoomIntensity): number {
  if (intensity === 'off') return 0;
  if (intensity === 'heavy') return 1.45;
  return 1.0;
}

export interface UseAudioAnalyserOptions {
  audioRef: MutableRefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  beatSyncEnabled: boolean;
  boomIntensity: BoomIntensity;
}

export interface UseAudioAnalyserReturn {
  analyserDataRef: MutableRefObject<AnalyserFrameData>;
  prefersReducedMotion: boolean;
  effectsActive: boolean;
  bassLevel: number;
  isBoomHit: boolean;
  ensureConnected: () => void;
  resumeContext: () => Promise<void>;
  triggerBoomPulse: () => void;
}

export function useAudioAnalyser({
  audioRef,
  isPlaying,
  beatSyncEnabled,
  boomIntensity,
}: UseAudioAnalyserOptions): UseAudioAnalyserReturn {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [bassLevel, setBassLevel] = useState(0);
  const [isBoomHit, setIsBoomHit] = useState(false);

  const graphRef = useRef<AudioGraphNodes | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastHitTimeRef = useRef<number>(0);
  const rollingAvgRef = useRef<number>(0.18);
  const lastUiSyncRef = useRef<number>(0);
  const hitReleaseTimerRef = useRef<number | null>(null);

  const analyserDataRef = useRef<AnalyserFrameData>({
    freqData: new Uint8Array(new ArrayBuffer(128)),
    bassLevel: 0,
    isBoomHit: false,
    boomEnergy: 0,
    barLevels: [0.22, 0.45, 0.28],
  });

  const effectsActive = beatSyncEnabled && !prefersReducedMotion;

  // Listen to OS reduced motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const ensureConnected = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!graphRef.current) {
      graphRef.current = getOrCreateAudioGraph(audio);
    }
  }, [audioRef]);

  const resumeContext = useCallback(async () => {
    ensureConnected();
    const graph = graphRef.current;
    if (graph && graph.ctx.state === 'suspended') {
      try {
        await graph.ctx.resume();
      } catch {
        // Ignore resume failure if no user gesture yet
      }
    }
  }, [ensureConnected]);

  const triggerBoomPulse = useCallback(() => {
    const data = analyserDataRef.current;
    const intensityMult = getIntensityMultiplier(boomIntensity);

    // Visual boom punch even when paused (unless beat sync / motion reduced)
    if (effectsActive) {
      data.boomEnergy = Math.max(data.boomEnergy, boomIntensity === 'heavy' ? 1.0 : 0.78);
      data.bassLevel = Math.max(data.bassLevel, boomIntensity === 'heavy' ? 1.0 : 0.78);
      data.isBoomHit = true;
      setIsBoomHit(true);
      setBassLevel(data.bassLevel);

      if (hitReleaseTimerRef.current) window.clearTimeout(hitReleaseTimerRef.current);
      hitReleaseTimerRef.current = window.setTimeout(() => {
        analyserDataRef.current.isBoomHit = false;
        setIsBoomHit(false);
      }, 170);
    }

    // Audio punch: smooth lowshelf bass-boost sweep + subtle soft sub thump through compressor
    if (intensityMult <= 0) return;
    ensureConnected();
    const graph = graphRef.current;
    if (!graph) return;

    if (graph.ctx.state === 'suspended') {
      void graph.ctx.resume().catch(() => undefined);
    }

    const now = graph.ctx.currentTime;
    const boostGainDb = boomIntensity === 'heavy' ? 10.5 : 5.5;

    try {
      const gainParam = graph.lowshelf.gain;
      gainParam.cancelScheduledValues(now);
      gainParam.setValueAtTime(Math.max(0, gainParam.value), now);
      gainParam.linearRampToValueAtTime(boostGainDb, now + 0.028);
      gainParam.exponentialRampToValueAtTime(0.05, now + 0.24);
      gainParam.setValueAtTime(0, now + 0.25);

      // Subtle tactile sub-bass accent routed safely into DynamicsCompressorNode
      const osc = graph.ctx.createOscillator();
      const subGain = graph.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(boomIntensity === 'heavy' ? 76 : 68, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.19);

      const peakAmp = boomIntensity === 'heavy' ? 0.11 : 0.055;
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(peakAmp, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

      osc.connect(subGain);
      subGain.connect(graph.compressor);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // Ignore scheduling errors
    }
  }, [boomIntensity, effectsActive, ensureConnected]);

  // Smooth 60fps requestAnimationFrame analysis loop
  useEffect(() => {
    const rootStyle = document.documentElement.style;
    const mult = getIntensityMultiplier(boomIntensity);

    if (!effectsActive) {
      rootStyle.setProperty('--sw-live-bass', '0');
      rootStyle.setProperty('--sw-live-hit', '0');
      rootStyle.setProperty('--sw-live-scale', '1');
      analyserDataRef.current.bassLevel = 0;
      analyserDataRef.current.isBoomHit = false;
      analyserDataRef.current.boomEnergy = 0;
      analyserDataRef.current.barLevels = [0.24, 0.35, 0.22];
      setBassLevel(0);
      setIsBoomHit(false);
      return;
    }

    const tick = (nowMs: number) => {
      const data = analyserDataRef.current;
      const graph = graphRef.current;
      let rawBass = 0;

      if (graph && isPlaying && graph.ctx.state === 'running') {
        const binCount = graph.analyser.frequencyBinCount;
        if (data.freqData.length !== binCount) {
          data.freqData = new Uint8Array(new ArrayBuffer(binCount));
        }
        graph.analyser.getByteFrequencyData(data.freqData);

        // Compute bin range for 20Hz - 150Hz bass spectrum
        const nyquist = graph.ctx.sampleRate / 2;
        const hzPerBin = nyquist / binCount;
        const startBin = Math.max(1, Math.floor(20 / hzPerBin));
        const endBin = Math.min(binCount - 1, Math.max(startBin + 2, Math.ceil(150 / hzPerBin)));

        let bassSum = 0;
        for (let i = startBin; i <= endBin; i += 1) {
          bassSum += data.freqData[i] / 255;
        }
        rawBass = bassSum / (endBin - startBin + 1);

        // Compute 3 live bar levels (low, mid, high-mid) for active row equalizer
        const midIdx = Math.min(binCount - 1, Math.floor(binCount * 0.22));
        const highIdx = Math.min(binCount - 1, Math.floor(binCount * 0.48));
        data.barLevels = [
          Math.max(0.18, Math.min(1, rawBass * 1.25 + data.boomEnergy * 0.3)),
          Math.max(0.18, Math.min(1, (data.freqData[midIdx] / 255) * 1.25)),
          Math.max(0.18, Math.min(1, (data.freqData[highIdx] / 255) * 1.35)),
        ];
      } else {
        // Gentle idle decay when paused or audio context is suspended
        for (let i = 0; i < data.freqData.length; i += 1) {
          data.freqData[i] = Math.floor(data.freqData[i] * 0.88);
        }
        data.barLevels = [
          Math.max(0.18, data.barLevels[0] * 0.9),
          Math.max(0.24, data.barLevels[1] * 0.9),
          Math.max(0.18, data.barLevels[2] * 0.9),
        ];
      }

      // Exponential rolling energy baseline + beat hit transient detection
      rollingAvgRef.current = rollingAvgRef.current * 0.92 + rawBass * 0.08;
      const threshold = Math.max(0.32, rollingAvgRef.current * 1.36);
      const cooldownPassed = nowMs - lastHitTimeRef.current > 165;

      let hitThisFrame = false;
      if (isPlaying && rawBass > threshold && rawBass - rollingAvgRef.current > 0.065 && cooldownPassed) {
        lastHitTimeRef.current = nowMs;
        hitThisFrame = true;
        data.boomEnergy = Math.max(data.boomEnergy, Math.min(1, rawBass * 1.18 * (mult || 0.7)));
        data.isBoomHit = true;

        if (hitReleaseTimerRef.current) window.clearTimeout(hitReleaseTimerRef.current);
        hitReleaseTimerRef.current = window.setTimeout(() => {
          analyserDataRef.current.isBoomHit = false;
          setIsBoomHit(false);
        }, 145);
      }

      // Smooth decay for manual click boom energy + bass level
      data.boomEnergy = Math.max(0, data.boomEnergy * 0.91 - 0.004);
      const scaledBass = Math.min(1, Math.max(rawBass * (mult || 0.65), data.boomEnergy));
      data.bassLevel = data.bassLevel * 0.72 + scaledBass * 0.28;

      const scaleDelta = boomIntensity === 'heavy' ? 0.075 : boomIntensity === 'off' ? 0.02 : 0.055;
      const liveScale = 1 + data.bassLevel * scaleDelta;

      // Update CSS vars directly for zero-overhead 60fps GPU scaling & glow
      rootStyle.setProperty('--sw-live-bass', data.bassLevel.toFixed(3));
      rootStyle.setProperty('--sw-live-hit', data.isBoomHit ? '1' : '0');
      rootStyle.setProperty('--sw-live-scale', liveScale.toFixed(4));

      // Throttle React state updates for discrete indicators (~15fps)
      if (hitThisFrame || nowMs - lastUiSyncRef.current > 70) {
        lastUiSyncRef.current = nowMs;
        setBassLevel(data.bassLevel);
        if (hitThisFrame) setIsBoomHit(true);
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (hitReleaseTimerRef.current !== null) {
        window.clearTimeout(hitReleaseTimerRef.current);
        hitReleaseTimerRef.current = null;
      }
      rootStyle.setProperty('--sw-live-bass', '0');
      rootStyle.setProperty('--sw-live-hit', '0');
      rootStyle.setProperty('--sw-live-scale', '1');
    };
  }, [boomIntensity, effectsActive, isPlaying]);

  return {
    analyserDataRef,
    prefersReducedMotion,
    effectsActive,
    bassLevel,
    isBoomHit,
    ensureConnected,
    resumeContext,
    triggerBoomPulse,
  };
}
