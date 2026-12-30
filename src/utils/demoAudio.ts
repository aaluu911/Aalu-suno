import type { Playlist, Track } from '../types/music';

interface DemoTrackSeed {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  duration: number;
  coverArtUrl: string;
  accentColor: string;
  isLiked: boolean;
  playCount: number;
  daysAgo: number;
  notes: string;
  lyrics: string;
  synthMode: 'lofi' | 'ambient' | 'synthwave' | 'acoustic' | 'jazz' | 'chillhop';
}

export const DEMO_SEEDS: DemoTrackSeed[] = [
  {
    id: 'demo_midnight_drift',
    title: 'Midnight Drift',
    artist: 'Nocturne Lab',
    album: 'Rain Over Mercer',
    genre: 'Lo-Fi',
    year: 2026,
    duration: 24,
    coverArtUrl: '/src/assets/images/cover_midnight_drift_1798627014136.jpg',
    accentColor: '#1f363d',
    isLiked: true,
    playCount: 14,
    daysAgo: 6,
    notes: 'Warm Rhodes seventh chords layered over gentle vinyl crackle and a slow 76 BPM pulse. Synthesized locally via Web Audio PCM.',
    lyrics: '[Instrumental — Soft Rhodes & Rain Texture]',
    synthMode: 'lofi',
  },
  {
    id: 'demo_velvet_horizon',
    title: 'Velvet Horizon',
    artist: 'Kira Solis',
    album: 'Dune Studies',
    genre: 'Ambient',
    year: 2026,
    duration: 26,
    coverArtUrl: '/src/assets/images/cover_velvet_horizon_1798627014272.jpg',
    accentColor: '#3a344c',
    isLiked: true,
    playCount: 9,
    daysAgo: 5,
    notes: 'Evolving stereo fifth drones with slow harmonic swells tuned to D minor. Designed for quiet focus.',
    lyrics: '[Instrumental — Wide Analog Pad]',
    synthMode: 'ambient',
  },
  {
    id: 'demo_analog_pulse',
    title: 'Analog Pulse',
    artist: 'Monolith FM',
    album: 'Voltage & Brass',
    genre: 'Electronic',
    year: 2025,
    duration: 22,
    coverArtUrl: '/src/assets/images/cover_analog_pulse_1798627014884.jpg',
    accentColor: '#4c3219',
    isLiked: false,
    playCount: 18,
    daysAgo: 4,
    notes: '112 BPM arpeggiated bassline with filtered saw harmonics and a crisp soft-kick groove.',
    lyrics: '[Instrumental — Modular Arpeggio Loop]',
    synthMode: 'synthwave',
  },
  {
    id: 'demo_cedar_rain',
    title: 'Cedar Rain',
    artist: 'Elias Thorne',
    album: 'Northern Canopy',
    genre: 'Acoustic',
    year: 2025,
    duration: 25,
    coverArtUrl: '/src/assets/images/cover_cedar_rain_1798627015049.jpg',
    accentColor: '#2c3a32',
    isLiked: true,
    playCount: 7,
    daysAgo: 3,
    notes: 'Gentle plucked fingerstyle intervals with natural decay resonance in G major.',
    lyrics: '[Instrumental — Plucked Acoustic Loop]',
    synthMode: 'acoustic',
  },
  {
    id: 'demo_glass_harbor',
    title: 'Glass Harbor',
    artist: 'North Pier Quartet',
    album: 'Concrete & Fog',
    genre: 'Jazz',
    year: 2026,
    duration: 24,
    coverArtUrl: '/src/assets/images/cover_glass_harbor_1798627014860.jpg',
    accentColor: '#2b3d4a',
    isLiked: false,
    playCount: 11,
    daysAgo: 2,
    notes: 'Laid-back modal electric keys with walking sine bass and brushed shimmer accents.',
    lyrics: '[Instrumental — Modal Jazz Sketch]',
    synthMode: 'jazz',
  },
  {
    id: 'demo_golden_tape',
    title: 'Golden Tape',
    artist: 'Reel Archive',
    album: 'Afternoon Sessions',
    genre: 'Chillhop',
    year: 2026,
    duration: 24,
    coverArtUrl: '/src/assets/images/cover_golden_tape_1798627017414.jpg',
    accentColor: '#4c3823',
    isLiked: true,
    playCount: 22,
    daysAgo: 1,
    notes: 'Saturated magnetic tape loop chords over a relaxed boom-bap pocket.',
    lyrics: '[Instrumental — Tape Loop Groove]',
    synthMode: 'chillhop',
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function encodeWavBlob(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const numChannels = 2;
  const numFrames = left.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function seededNoise(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function generateDemoWavBlob(mode: DemoTrackSeed['synthMode'], durationSec: number): Blob {
  // 22050 Hz stereo keeps each demo track super lightweight (~1 MB) and fast to generate
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const chordsByMode: Record<DemoTrackSeed['synthMode'], number[][]> = {
    lofi: [
      [53, 57, 60, 64], // Fmaj7
      [52, 55, 59, 62], // Em7
      [50, 53, 57, 60], // Dm7
      [48, 52, 55, 59], // Cmaj7
    ],
    ambient: [
      [50, 57, 62, 69],
      [46, 53, 58, 65],
      [48, 55, 60, 67],
      [45, 52, 57, 64],
    ],
    synthwave: [
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [48, 55, 60, 64], // C
      [43, 50, 55, 59], // G
    ],
    acoustic: [
      [55, 59, 62, 67], // G
      [52, 55, 59, 64], // Em
      [48, 52, 55, 60], // C
      [50, 54, 57, 62], // D
    ],
    jazz: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [48, 52, 55, 59, 62], // Cmaj9
      [45, 48, 52, 55, 59], // Am9
    ],
    chillhop: [
      [49, 53, 56, 60], // Db maj7
      [46, 49, 53, 56], // Bbm7
      [51, 54, 58, 61], // Ebm7
      [44, 48, 51, 54], // Ab7
    ],
  };

  const chords = chordsByMode[mode];
  const barDuration = durationSec / 8;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDuration);
    const barPos = (t % barDuration) / barDuration;
    const chord = chords[barIndex % chords.length];

    let sampleL = 0;
    let sampleR = 0;

    if (mode === 'lofi' || mode === 'chillhop') {
      const env = Math.min(1, barPos * 16) * Math.exp(-barPos * 1.4);
      const detune = mode === 'lofi' ? 0.0025 : 0.0018;
      for (let n = 0; n < chord.length; n += 1) {
        const f = midiToFreq(chord[n]);
        const wobble = 1 + Math.sin(t * 1.8 + n) * 0.002;
        const toneL =
          Math.sin(2 * Math.PI * f * wobble * t) * 0.7 +
          Math.sin(2 * Math.PI * f * 2 * wobble * t) * 0.12;
        const toneR =
          Math.sin(2 * Math.PI * f * (1 + detune) * wobble * t) * 0.7 +
          Math.sin(2 * Math.PI * f * 2 * (1 - detune) * wobble * t) * 0.12;
        sampleL += toneL * env * 0.12;
        sampleR += toneR * env * 0.12;
      }

      // Soft warm kick & hi-hat groove
      const beatLen = barDuration / 4;
      const beatPos = (t % beatLen) / beatLen;
      const beatIdx = Math.floor((t % barDuration) / beatLen);
      if (beatIdx === 0 || (mode === 'chillhop' && beatIdx === 2)) {
        const kickEnv = Math.exp(-beatPos * 18);
        const kickFreq = 52 + 88 * Math.exp(-beatPos * 26);
        const kick = Math.sin(2 * Math.PI * kickFreq * (t % beatLen)) * kickEnv * 0.34;
        sampleL += kick;
        sampleR += kick;
      }
      if (beatIdx === 1 || beatIdx === 3) {
        const snareEnv = Math.exp(-beatPos * 24);
        const snare = seededNoise(i) * snareEnv * 0.07;
        sampleL += snare;
        sampleR += snare;
      }
      // Subtle vinyl dust
      const dust = seededNoise(i * 3) * (Math.abs(seededNoise(i * 7)) > 0.996 ? 0.09 : 0.007);
      sampleL += dust;
      sampleR += dust * 0.85;
    } else if (mode === 'ambient') {
      const env = Math.sin(Math.PI * barPos) * 0.85 + 0.15;
      for (let n = 0; n < chord.length; n += 1) {
        const f = midiToFreq(chord[n]);
        const drift = Math.sin(t * (0.25 + n * 0.07)) * 0.004;
        const vL =
          Math.sin(2 * Math.PI * f * (1 + drift) * t) * 0.7 +
          Math.sin(2 * Math.PI * f * 1.5 * t) * 0.18;
        const vR =
          Math.sin(2 * Math.PI * f * (1 - drift) * t) * 0.7 +
          Math.sin(2 * Math.PI * f * 2 * t) * 0.14;
        sampleL += vL * env * 0.13;
        sampleR += vR * env * 0.13;
      }
    } else if (mode === 'synthwave') {
      const stepLen = barDuration / 8;
      const stepIdx = Math.floor((t % barDuration) / stepLen);
      const stepPos = (t % stepLen) / stepLen;
      const arpNote = chord[stepIdx % chord.length] + (stepIdx >= 4 ? 12 : 0);
      const arpFreq = midiToFreq(arpNote);
      const arpEnv = Math.exp(-stepPos * 6.5);
      // Warm soft sawtooth approximation (first 4 harmonics)
      const arp =
        (Math.sin(2 * Math.PI * arpFreq * t) +
          0.42 * Math.sin(4 * Math.PI * arpFreq * t) +
          0.2 * Math.sin(6 * Math.PI * arpFreq * t)) *
        arpEnv *
        0.13;
      const pan = stepIdx % 2 === 0 ? 0.8 : 0.45;
      sampleL += arp * pan;
      sampleR += arp * (1.25 - pan);

      // Driving sub bass on root
      const bassFreq = midiToFreq(chord[0] - 12);
      const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.18;
      sampleL += bass;
      sampleR += bass;

      // Four-on-the-floor soft kick
      const beatLen = barDuration / 4;
      const beatPos = (t % beatLen) / beatLen;
      const kickEnv = Math.exp(-beatPos * 16);
      const kickFreq = 48 + 110 * Math.exp(-beatPos * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * (t % beatLen)) * kickEnv * 0.28;
      sampleL += kick;
      sampleR += kick;
    } else if (mode === 'acoustic') {
      const pluckLen = barDuration / 4;
      const pluckIdx = Math.floor((t % barDuration) / pluckLen);
      const pluckPos = (t % pluckLen) / pluckLen;
      const note = chord[pluckIdx % chord.length] + (pluckIdx === 3 ? 12 : 0);
      const f = midiToFreq(note);
      const env = Math.exp(-pluckPos * 3.8);
      const body =
        (Math.sin(2 * Math.PI * f * t) * 0.72 +
          Math.sin(4 * Math.PI * f * t) * 0.24 +
          Math.sin(6 * Math.PI * f * t) * 0.08) *
        env *
        0.24;
      sampleL += body * 0.9;
      sampleR += body * 1.0;

      // Subtle sustained root bed
      const root = midiToFreq(chord[0] - 12);
      const bed = Math.sin(2 * Math.PI * root * t) * Math.exp(-barPos * 1.6) * 0.14;
      sampleL += bed;
      sampleR += bed;
    } else if (mode === 'jazz') {
      const env = Math.min(1, barPos * 10) * Math.exp(-barPos * 1.1);
      for (let n = 0; n < chord.length; n += 1) {
        const f = midiToFreq(chord[n]);
        const tremolo = 0.85 + 0.15 * Math.sin(2 * Math.PI * 3.2 * t);
        const val = Math.sin(2 * Math.PI * f * t) * env * tremolo * 0.095;
        sampleL += val * (n % 2 === 0 ? 1 : 0.75);
        sampleR += val * (n % 2 === 0 ? 0.75 : 1);
      }
      // Walking bass line
      const stepLen = barDuration / 4;
      const stepIdx = Math.floor((t % barDuration) / stepLen);
      const stepPos = (t % stepLen) / stepLen;
      const walkOffsets = [0, 3, 5, 7];
      const bassFreq = midiToFreq(chord[0] - 12 + walkOffsets[stepIdx % 4]);
      const bass = Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-stepPos * 3.5) * 0.2;
      sampleL += bass;
      sampleR += bass;

      // Gentle brush shimmer
      const brushEnv = Math.exp(-stepPos * 14);
      const brush = seededNoise(i) * brushEnv * 0.025;
      sampleL += brush;
      sampleR += brush * 0.9;
    }

    // Smooth fade-in and fade-out for clean loop playback
    let masterGain = 0.85;
    if (i < sampleRate * 0.25) {
      masterGain *= i / (sampleRate * 0.25);
    } else if (i > totalSamples - sampleRate * 0.6) {
      masterGain *= (totalSamples - i) / (sampleRate * 0.6);
    }

    left[i] = sampleL * masterGain;
    right[i] = sampleR * masterGain;
  }

  return encodeWavBlob(left, right, sampleRate);
}

export function buildDemoLibraryObjects(): {
  tracksWithBlobs: Array<{ track: Track; blob: Blob }>;
  playlists: Playlist[];
} {
  const now = Date.now();
  const dayMs = 86_400_000;

  const tracksWithBlobs = DEMO_SEEDS.map((seed, index) => {
    const blob = generateDemoWavBlob(seed.synthMode, seed.duration);
    const dateAdded = now - seed.daysAgo * dayMs;
    const track: Track = {
      id: seed.id,
      title: seed.title,
      artist: seed.artist,
      album: seed.album,
      genre: seed.genre,
      year: seed.year,
      duration: seed.duration,
      dateAdded,
      playCount: seed.playCount,
      lastPlayed: now - (index + 1) * 3_600_000 * 3,
      isLiked: seed.isLiked,
      likedAt: seed.isLiked ? dateAdded + 30000 : undefined,
      coverArtUrl: seed.coverArtUrl,
      accentColor: seed.accentColor,
      notes: seed.notes,
      lyrics: seed.lyrics,
      fileName: `${seed.artist} - ${seed.title}.wav`,
      mimeType: 'audio/wav',
      fileSize: blob.size,
      isDemo: true,
    };
    return { track, blob };
  });

  const playlists: Playlist[] = [
    {
      id: 'pl_late_night_focus',
      name: 'Late Night Focus',
      description: 'Quiet ambient textures, lo-fi chords, and soft instrumental loops for deep work.',
      coverArtUrl: '/src/assets/images/cover_midnight_drift_1798627014136.jpg',
      accentColor: '#1f363d',
      trackIds: ['demo_midnight_drift', 'demo_velvet_horizon', 'demo_cedar_rain'],
      createdAt: now - 5 * dayMs,
      updatedAt: now - 1 * dayMs,
    },
    {
      id: 'pl_analog_sessions',
      name: 'Analog Sessions',
      description: 'Warm tape grooves, vintage synths, and modal jazz sketches.',
      coverArtUrl: '/src/assets/images/cover_golden_tape_1798627017414.jpg',
      accentColor: '#4c3823',
      trackIds: ['demo_golden_tape', 'demo_analog_pulse', 'demo_glass_harbor'],
      createdAt: now - 4 * dayMs,
      updatedAt: now - 2 * dayMs,
    },
  ];

  return { tracksWithBlobs, playlists };
}
