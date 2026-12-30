import type { HistoryEntry, PlaybackPreferences, Playlist, Track } from '../types/music';

const DB_NAME = 'soundwave_local_db';
const DB_VERSION = 1;

const STORES = {
  tracks: 'tracks',
  audioBlobs: 'audioBlobs',
  coverBlobs: 'coverBlobs',
  playlists: 'playlists',
  history: 'history',
  meta: 'meta',
} as const;

interface StoredBlobRecord {
  id: string;
  blob: Blob;
  size: number;
  mimeType: string;
  createdAt: number;
}

interface MetaRecord<T = unknown> {
  key: string;
  value: T;
}

export const DEFAULT_PREFERENCES: PlaybackPreferences = {
  volume: 0.78,
  isMuted: false,
  shuffle: false,
  repeatMode: 'off',
  lastTrackId: null,
  lastQueueIds: [],
  rightPanelOpen: true,
  rightPanelTab: 'nowPlaying',
  sidebarWidth: 280,
  sidebarCollapsed: false,
  beatSyncEnabled: true,
  boomIntensity: 'subtle',
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.tracks)) {
        const trackStore = db.createObjectStore(STORES.tracks, { keyPath: 'id' });
        trackStore.createIndex('dateAdded', 'dateAdded', { unique: false });
        trackStore.createIndex('isLiked', 'isLiked', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.audioBlobs)) {
        db.createObjectStore(STORES.audioBlobs, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.coverBlobs)) {
        db.createObjectStore(STORES.coverBlobs, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.playlists)) {
        db.createObjectStore(STORES.playlists, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.history)) {
        const historyStore = db.createObjectStore(STORES.history, { keyPath: 'id' });
        historyStore.createIndex('playedAt', 'playedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function runRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export async function getAllTracks(): Promise<Track[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.tracks, 'readonly');
  const tracks = await runRequest<Track[]>(tx.objectStore(STORES.tracks).getAll());
  return tracks.sort((a, b) => b.dateAdded - a.dateAdded);
}

export async function saveTrackWithAudio(
  track: Track,
  audioBlob: Blob,
  coverBlob?: Blob | null
): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORES.tracks, STORES.audioBlobs, STORES.coverBlobs],
    'readwrite'
  );

  tx.objectStore(STORES.tracks).put(track);
  const audioRecord: StoredBlobRecord = {
    id: track.id,
    blob: audioBlob,
    size: audioBlob.size,
    mimeType: audioBlob.type || track.mimeType,
    createdAt: Date.now(),
  };
  tx.objectStore(STORES.audioBlobs).put(audioRecord);

  if (coverBlob && track.coverArtBlobId) {
    const coverRecord: StoredBlobRecord = {
      id: track.coverArtBlobId,
      blob: coverBlob,
      size: coverBlob.size,
      mimeType: coverBlob.type || 'image/jpeg',
      createdAt: Date.now(),
    };
    tx.objectStore(STORES.coverBlobs).put(coverRecord);
  }

  await waitForTransaction(tx);
}

export async function updateTrack(track: Track): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.tracks, 'readwrite');
  tx.objectStore(STORES.tracks).put(track);
  await waitForTransaction(tx);
}

export async function deleteTrackById(trackId: string, coverArtBlobId?: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORES.tracks, STORES.audioBlobs, STORES.coverBlobs],
    'readwrite'
  );
  tx.objectStore(STORES.tracks).delete(trackId);
  tx.objectStore(STORES.audioBlobs).delete(trackId);
  if (coverArtBlobId) {
    tx.objectStore(STORES.coverBlobs).delete(coverArtBlobId);
  }
  await waitForTransaction(tx);
}

export async function getAudioBlob(trackId: string): Promise<Blob | null> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.audioBlobs, 'readonly');
  const record = await runRequest<StoredBlobRecord | undefined>(
    tx.objectStore(STORES.audioBlobs).get(trackId)
  );
  return record?.blob ?? null;
}

export async function saveCoverBlob(blobId: string, blob: Blob): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.coverBlobs, 'readwrite');
  const record: StoredBlobRecord = {
    id: blobId,
    blob,
    size: blob.size,
    mimeType: blob.type || 'image/jpeg',
    createdAt: Date.now(),
  };
  tx.objectStore(STORES.coverBlobs).put(record);
  await waitForTransaction(tx);
}

export async function getCoverBlob(blobId: string): Promise<Blob | null> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.coverBlobs, 'readonly');
  const record = await runRequest<StoredBlobRecord | undefined>(
    tx.objectStore(STORES.coverBlobs).get(blobId)
  );
  return record?.blob ?? null;
}

export async function deleteCoverBlob(blobId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.coverBlobs, 'readwrite');
  tx.objectStore(STORES.coverBlobs).delete(blobId);
  await waitForTransaction(tx);
}

export async function getAllPlaylists(): Promise<Playlist[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.playlists, 'readonly');
  const playlists = await runRequest<Playlist[]>(tx.objectStore(STORES.playlists).getAll());
  return playlists.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function savePlaylist(playlist: Playlist): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.playlists, 'readwrite');
  tx.objectStore(STORES.playlists).put(playlist);
  await waitForTransaction(tx);
}

export async function deletePlaylistById(playlistId: string, coverArtBlobId?: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.playlists, STORES.coverBlobs], 'readwrite');
  tx.objectStore(STORES.playlists).delete(playlistId);
  if (coverArtBlobId) {
    tx.objectStore(STORES.coverBlobs).delete(coverArtBlobId);
  }
  await waitForTransaction(tx);
}

export async function getRecentHistory(limit = 50): Promise<HistoryEntry[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readonly');
  const all = await runRequest<HistoryEntry[]>(tx.objectStore(STORES.history).getAll());
  return all.sort((a, b) => b.playedAt - a.playedAt).slice(0, limit);
}

export async function addHistoryEntry(entry: HistoryEntry): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readwrite');
  const store = tx.objectStore(STORES.history);
  store.put(entry);

  const all = await runRequest<HistoryEntry[]>(store.getAll());
  if (all.length > 100) {
    const sorted = all.sort((a, b) => b.playedAt - a.playedAt);
    for (const stale of sorted.slice(100)) {
      store.delete(stale.id);
    }
  }
  await waitForTransaction(tx);
}

export async function clearHistory(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.history, 'readwrite');
  tx.objectStore(STORES.history).clear();
  await waitForTransaction(tx);
}

export async function getMetaValue<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.meta, 'readonly');
  const record = await runRequest<MetaRecord<T> | undefined>(
    tx.objectStore(STORES.meta).get(key)
  );
  return record ? record.value : null;
}

export async function setMetaValue<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORES.meta, 'readwrite');
  tx.objectStore(STORES.meta).put({ key, value });
  await waitForTransaction(tx);
}

export async function calculateStoredBlobBytes(): Promise<{
  audioBytes: number;
  coverBytes: number;
}> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.audioBlobs, STORES.coverBlobs], 'readonly');
  const [audioRecords, coverRecords] = await Promise.all([
    runRequest<StoredBlobRecord[]>(tx.objectStore(STORES.audioBlobs).getAll()),
    runRequest<StoredBlobRecord[]>(tx.objectStore(STORES.coverBlobs).getAll()),
  ]);

  const audioBytes = audioRecords.reduce((sum, rec) => sum + (rec.size || rec.blob.size || 0), 0);
  const coverBytes = coverRecords.reduce((sum, rec) => sum + (rec.size || rec.blob.size || 0), 0);
  return { audioBytes, coverBytes };
}

export async function clearAllDatabaseData(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.tracks,
      STORES.audioBlobs,
      STORES.coverBlobs,
      STORES.playlists,
      STORES.history,
      STORES.meta,
    ],
    'readwrite'
  );
  tx.objectStore(STORES.tracks).clear();
  tx.objectStore(STORES.audioBlobs).clear();
  tx.objectStore(STORES.coverBlobs).clear();
  tx.objectStore(STORES.playlists).clear();
  tx.objectStore(STORES.history).clear();
  tx.objectStore(STORES.meta).clear();
  await waitForTransaction(tx);
}

const PREFS_STORAGE_KEY = 'soundwave_playback_prefs_v1';

export function loadPreferences(): PlaybackPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<PlaybackPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      volume:
        typeof parsed.volume === 'number'
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_PREFERENCES.volume,
      sidebarWidth:
        typeof parsed.sidebarWidth === 'number'
          ? Math.max(220, Math.min(380, parsed.sidebarWidth))
          : DEFAULT_PREFERENCES.sidebarWidth,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: PlaybackPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors on localStorage
  }
}
