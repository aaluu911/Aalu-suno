import { getAudioBlob } from '../db/database';
import type { Track } from '../types/music';

const MIME_TO_EXT: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/flac': '.flac',
  'audio/x-flac': '.flac',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/m4a': '.m4a',
};

const VALID_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a'];

export function sanitizeFileNamePart(value: string, fallback: string): string {
  const cleaned = value
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '');
  return cleaned || fallback;
}

export function getTrackFileExtension(track: Track, blob?: Blob | null): string {
  const lowerOriginal = (track.fileName || '').toLowerCase();
  const matchedOriginal = VALID_EXTENSIONS.find((ext) => lowerOriginal.endsWith(ext));
  if (matchedOriginal) return matchedOriginal;

  const mime = (blob?.type || track.mimeType || '').toLowerCase();
  if (MIME_TO_EXT[mime]) return MIME_TO_EXT[mime];

  return '.mp3';
}

export function buildDownloadFileName(track: Track, blob?: Blob | null): string {
  const artist = sanitizeFileNamePart(track.artist, 'Unknown Artist');
  const title = sanitizeFileNamePart(track.title, 'Untitled Track');
  const ext = getTrackFileExtension(track, blob);
  return `${artist} - ${title}${ext}`;
}

export async function downloadTrackFromIndexedDB(
  track: Track
): Promise<{ ok: boolean; fileName: string; error?: string }> {
  try {
    const blob = await getAudioBlob(track.id);
    if (!blob) {
      return {
        ok: false,
        fileName: '',
        error: 'Audio file not found in local storage.',
      };
    }

    const fileName = buildDownloadFileName(track, blob);
    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    // Revoke immediately after browser dispatches the download
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 0);

    return { ok: true, fileName };
  } catch (err) {
    return {
      ok: false,
      fileName: '',
      error: err instanceof Error ? err.message : 'Download failed.',
    };
  }
}

export async function downloadMultipleTracks(
  tracks: Track[]
): Promise<{ succeeded: number; failed: number }> {
  let succeeded = 0;
  let failed = 0;

  for (let i = 0; i < tracks.length; i += 1) {
    const result = await downloadTrackFromIndexedDB(tracks[i]);
    if (result.ok) {
      succeeded += 1;
    } else {
      failed += 1;
    }
    if (i < tracks.length - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 260));
    }
  }

  return { succeeded, failed };
}
