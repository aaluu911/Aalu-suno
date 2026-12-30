import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  addHistoryEntry,
  calculateStoredBlobBytes,
  clearAllDatabaseData,
  deleteCoverBlob,
  deletePlaylistById,
  deleteTrackById,
  getAllPlaylists,
  getAllTracks,
  getCoverBlob,
  getRecentHistory,
  saveCoverBlob,
  savePlaylist,
  saveTrackWithAudio,
  updateTrack,
} from '../db/database';
import type {
  HistoryEntry,
  LibraryExportData,
  Playlist,
  StorageBreakdown,
  ToastMessage,
  Track,
} from '../types/music';
import { downloadMultipleTracks, downloadTrackFromIndexedDB } from '../utils/download';
import { createId, extractDominantColor } from '../utils/format';

export interface NewTrackInput {
  file: File;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year?: number;
  duration: number;
  lyrics?: string;
  notes?: string;
  coverFile?: File | null;
}

export interface UpdateTrackInput {
  title: string;
  artist: string;
  album: string;
  genre: string;
  year?: number;
  lyrics?: string;
  notes?: string;
  coverFile?: File | null;
  removeCover?: boolean;
}

interface LibraryContextValue {
  tracks: Track[];
  playlists: Playlist[];
  history: HistoryEntry[];
  isLoading: boolean;
  storageInfo: StorageBreakdown;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (text: string, variant?: ToastMessage['variant']) => void;
  getTrackById: (id: string) => Track | undefined;
  addUploadedTrack: (input: NewTrackInput) => Promise<Track>;
  updateTrackDetails: (id: string, updates: UpdateTrackInput) => Promise<Track | null>;
  deleteTrack: (id: string) => Promise<void>;
  downloadTrack: (track: Track) => Promise<void>;
  downloadTracks: (trackList: Track[], label?: string) => Promise<void>;
  toggleLike: (id: string) => Promise<void>;
  recordTrackPlay: (id: string) => Promise<void>;
  createPlaylist: (data: {
    name: string;
    description: string;
    coverFile?: File | null;
  }) => Promise<Playlist>;
  updatePlaylistDetails: (
    id: string,
    data: {
      name: string;
      description: string;
      coverFile?: File | null;
      removeCover?: boolean;
    }
  ) => Promise<Playlist | null>;
  deletePlaylist: (id: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  reorderPlaylistTracks: (playlistId: string, trackIds: string[]) => Promise<void>;
  importMetadataJson: (data: LibraryExportData) => Promise<void>;
  clearAllData: () => Promise<void>;
  refreshStorageInfo: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

const LEGACY_DEMO_PLAYLIST_IDS = new Set(['pl_late_night_focus', 'pl_analog_sessions']);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [storageInfo, setStorageInfo] = useState<StorageBreakdown>({
    usageBytes: 0,
    quotaBytes: 0,
    audioBytes: 0,
    coverBytes: 0,
    trackCount: 0,
    playlistCount: 0,
  });

  const coverObjectUrlsRef = useRef<Map<string, string>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'default') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const hydrateCoverUrl = useCallback(async (blobId?: string, fallbackUrl?: string) => {
    if (!blobId) return fallbackUrl;
    const existing = coverObjectUrlsRef.current.get(blobId);
    if (existing) return existing;
    const blob = await getCoverBlob(blobId);
    if (!blob) return fallbackUrl;
    const objectUrl = URL.createObjectURL(blob);
    coverObjectUrlsRef.current.set(blobId, objectUrl);
    return objectUrl;
  }, []);

  const revokeCoverUrl = useCallback((blobId?: string) => {
    if (!blobId) return;
    const url = coverObjectUrlsRef.current.get(blobId);
    if (url) {
      URL.revokeObjectURL(url);
      coverObjectUrlsRef.current.delete(blobId);
    }
  }, []);

  const refreshStorageInfo = useCallback(
    async (nextTracks?: Track[], nextPlaylists?: Playlist[]) => {
      try {
        const [{ audioBytes, coverBytes }, estimate] = await Promise.all([
          calculateStoredBlobBytes(),
          typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate
            ? navigator.storage.estimate()
            : Promise.resolve({ usage: 0, quota: 0 }),
        ]);

        setStorageInfo({
          usageBytes: estimate.usage ?? audioBytes + coverBytes,
          quotaBytes: estimate.quota ?? 0,
          audioBytes,
          coverBytes,
          trackCount: nextTracks ? nextTracks.length : tracks.length,
          playlistCount: nextPlaylists ? nextPlaylists.length : playlists.length,
        });
      } catch {
        // Ignore storage estimate failure
      }
    },
    [playlists.length, tracks.length]
  );

  const loadLibrary = useCallback(async () => {
    setIsLoading(true);
    try {
      const rawTracks = await getAllTracks();
      const rawPlaylists = await getAllPlaylists();

      // Purge any legacy demo tracks or seeded mock playlists from earlier sessions
      const demoTracks = rawTracks.filter((t) => t.isDemo || t.id.startsWith('demo_'));
      for (const dt of demoTracks) {
        await deleteTrackById(dt.id, dt.coverArtBlobId);
      }

      const demoIds = new Set(demoTracks.map((t) => t.id));
      const userTracks = rawTracks.filter((t) => !demoIds.has(t.id));

      const userPlaylists: Playlist[] = [];
      for (const pl of rawPlaylists) {
        if (LEGACY_DEMO_PLAYLIST_IDS.has(pl.id)) {
          await deletePlaylistById(pl.id, pl.coverArtBlobId);
          continue;
        }
        const cleanedTrackIds = pl.trackIds.filter((tid) => !demoIds.has(tid));
        if (cleanedTrackIds.length !== pl.trackIds.length) {
          const updatedPl: Playlist = { ...pl, trackIds: cleanedTrackIds, updatedAt: Date.now() };
          await savePlaylist(updatedPl);
          userPlaylists.push(updatedPl);
        } else {
          userPlaylists.push(pl);
        }
      }

      const hydratedTracks = await Promise.all(
        userTracks.map(async (track) => {
          if (track.coverArtBlobId) {
            const url = await hydrateCoverUrl(track.coverArtBlobId);
            return { ...track, coverArtUrl: url };
          }
          return track;
        })
      );

      const hydratedPlaylists = await Promise.all(
        userPlaylists.map(async (playlist) => {
          if (playlist.coverArtBlobId) {
            const url = await hydrateCoverUrl(playlist.coverArtBlobId);
            return { ...playlist, coverArtUrl: url };
          }
          return playlist;
        })
      );

      const validTrackIds = new Set(hydratedTracks.map((t) => t.id));
      const loadedHistory = (await getRecentHistory(60)).filter((entry) =>
        validTrackIds.has(entry.trackId)
      );

      setTracks(hydratedTracks);
      setPlaylists(hydratedPlaylists);
      setHistory(loadedHistory);
      await refreshStorageInfo(hydratedTracks, hydratedPlaylists);
    } catch (error) {
      console.error('Failed to initialize library:', error);
      showToast('Could not open local browser storage.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [hydrateCoverUrl, refreshStorageInfo, showToast]);

  useEffect(() => {
    void loadLibrary();
    const urlsMap = coverObjectUrlsRef.current;
    return () => {
      urlsMap.forEach((url) => URL.revokeObjectURL(url));
      urlsMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getTrackById = useCallback(
    (id: string) => tracks.find((t) => t.id === id),
    [tracks]
  );

  const addUploadedTrack = useCallback(
    async (input: NewTrackInput): Promise<Track> => {
      const id = createId('trk');
      let coverArtBlobId: string | undefined;
      let coverArtUrl: string | undefined;
      let accentColor = '#283630';

      if (input.coverFile) {
        coverArtBlobId = createId('cov');
        const tempUrl = URL.createObjectURL(input.coverFile);
        coverObjectUrlsRef.current.set(coverArtBlobId, tempUrl);
        coverArtUrl = tempUrl;
        accentColor = await extractDominantColor(tempUrl);
      }

      const trackRecord: Track = {
        id,
        title: input.title.trim() || 'Untitled Track',
        artist: input.artist.trim() || 'Unknown Artist',
        album: input.album.trim() || 'Single',
        genre: input.genre.trim() || 'Other',
        year: input.year,
        duration: input.duration,
        dateAdded: Date.now(),
        playCount: 0,
        isLiked: false,
        coverArtBlobId,
        coverArtUrl: undefined,
        accentColor,
        lyrics: input.lyrics?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        fileName: input.file.name,
        mimeType: input.file.type || 'audio/mpeg',
        fileSize: input.file.size,
        isDemo: false,
      };

      await saveTrackWithAudio(trackRecord, input.file, input.coverFile ?? null);

      const hydratedTrack: Track = {
        ...trackRecord,
        coverArtUrl,
      };

      setTracks((prev) => {
        const next = [hydratedTrack, ...prev];
        void refreshStorageInfo(next, playlists);
        return next;
      });

      return hydratedTrack;
    },
    [playlists, refreshStorageInfo]
  );

  const updateTrackDetails = useCallback(
    async (id: string, updates: UpdateTrackInput): Promise<Track | null> => {
      const existing = tracks.find((t) => t.id === id);
      if (!existing) return null;

      let nextBlobId = existing.coverArtBlobId;
      let nextCoverUrl = existing.coverArtUrl;
      let nextAccent = existing.accentColor;

      if (updates.removeCover && existing.coverArtBlobId) {
        await deleteCoverBlob(existing.coverArtBlobId);
        revokeCoverUrl(existing.coverArtBlobId);
        nextBlobId = undefined;
        nextCoverUrl = undefined;
        nextAccent = '#283630';
      } else if (updates.removeCover) {
        nextBlobId = undefined;
        nextCoverUrl = undefined;
        nextAccent = '#283630';
      }

      if (updates.coverFile) {
        if (existing.coverArtBlobId) {
          await deleteCoverBlob(existing.coverArtBlobId);
          revokeCoverUrl(existing.coverArtBlobId);
        }
        nextBlobId = createId('cov');
        await saveCoverBlob(nextBlobId, updates.coverFile);
        const objectUrl = URL.createObjectURL(updates.coverFile);
        coverObjectUrlsRef.current.set(nextBlobId, objectUrl);
        nextCoverUrl = objectUrl;
        nextAccent = await extractDominantColor(objectUrl);
      }

      const persistedTrack: Track = {
        ...existing,
        title: updates.title.trim() || existing.title,
        artist: updates.artist.trim() || 'Unknown Artist',
        album: updates.album.trim() || 'Single',
        genre: updates.genre.trim() || 'Other',
        year: updates.year,
        lyrics: updates.lyrics?.trim() || undefined,
        notes: updates.notes?.trim() || undefined,
        coverArtBlobId: nextBlobId,
        coverArtUrl: nextBlobId ? undefined : nextCoverUrl,
        accentColor: nextAccent,
      };

      await updateTrack(persistedTrack);

      const hydrated: Track = {
        ...persistedTrack,
        coverArtUrl: nextCoverUrl,
      };

      setTracks((prev) => {
        const next = prev.map((t) => (t.id === id ? hydrated : t));
        void refreshStorageInfo(next, playlists);
        return next;
      });
      showToast('Track details updated.', 'success');
      return hydrated;
    },
    [playlists, refreshStorageInfo, revokeCoverUrl, showToast, tracks]
  );

  const deleteTrack = useCallback(
    async (id: string) => {
      const target = tracks.find((t) => t.id === id);
      if (!target) return;

      await deleteTrackById(id, target.coverArtBlobId);
      revokeCoverUrl(target.coverArtBlobId);

      const nextTracks = tracks.filter((t) => t.id !== id);
      setTracks(nextTracks);

      const affectedPlaylists = playlists.filter((p) => p.trackIds.includes(id));
      const nextPlaylists = playlists.map((p) =>
        p.trackIds.includes(id)
          ? { ...p, trackIds: p.trackIds.filter((tid) => tid !== id), updatedAt: Date.now() }
          : p
      );
      setPlaylists(nextPlaylists);

      for (const pl of affectedPlaylists) {
        await savePlaylist({
          ...pl,
          trackIds: pl.trackIds.filter((tid) => tid !== id),
          updatedAt: Date.now(),
        });
      }

      setHistory((prev) => prev.filter((h) => h.trackId !== id));
      await refreshStorageInfo(nextTracks, nextPlaylists);
      showToast(`Deleted "${target.title}".`);
    },
    [playlists, refreshStorageInfo, revokeCoverUrl, showToast, tracks]
  );

  const downloadTrack = useCallback(
    async (track: Track) => {
      const result = await downloadTrackFromIndexedDB(track);
      if (result.ok) {
        showToast(`Downloading "${result.fileName}"`, 'success');
      } else {
        showToast(result.error || 'Could not download audio file.', 'error');
      }
    },
    [showToast]
  );

  const downloadTracks = useCallback(
    async (trackList: Track[], label?: string) => {
      if (trackList.length === 0) return;
      showToast(
        `Starting download of ${trackList.length} ${
          trackList.length === 1 ? 'song' : 'songs'
        }${label ? ` from "${label}"` : ''}...`
      );
      const { succeeded, failed } = await downloadMultipleTracks(trackList);
      if (failed === 0) {
        showToast(
          `Downloaded ${succeeded} ${succeeded === 1 ? 'song' : 'songs'}.`,
          'success'
        );
      } else {
        showToast(
          `Downloaded ${succeeded}, ${failed} failed.`,
          succeeded > 0 ? 'default' : 'error'
        );
      }
    },
    [showToast]
  );

  const toggleLike = useCallback(
    async (id: string) => {
      const target = tracks.find((t) => t.id === id);
      if (!target) return;

      const nextLiked = !target.isLiked;
      const persisted: Track = {
        ...target,
        isLiked: nextLiked,
        likedAt: nextLiked ? Date.now() : undefined,
        coverArtUrl: target.coverArtBlobId ? undefined : target.coverArtUrl,
      };
      await updateTrack(persisted);

      setTracks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, isLiked: nextLiked, likedAt: persisted.likedAt }
            : t
        )
      );
      showToast(nextLiked ? 'Added to Liked Songs.' : 'Removed from Liked Songs.');
    },
    [showToast, tracks]
  );

  const recordTrackPlay = useCallback(
    async (id: string) => {
      const target = tracks.find((t) => t.id === id);
      if (!target) return;
      const now = Date.now();

      const persisted: Track = {
        ...target,
        playCount: (target.playCount || 0) + 1,
        lastPlayed: now,
        coverArtUrl: target.coverArtBlobId ? undefined : target.coverArtUrl,
      };
      await updateTrack(persisted);

      const entry: HistoryEntry = {
        id: createId('hist'),
        trackId: id,
        playedAt: now,
      };
      await addHistoryEntry(entry);

      setTracks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, playCount: persisted.playCount, lastPlayed: now } : t
        )
      );
      setHistory((prev) => [entry, ...prev].slice(0, 60));
    },
    [tracks]
  );

  const createPlaylist = useCallback(
    async (data: { name: string; description: string; coverFile?: File | null }) => {
      const id = createId('pl');
      let coverArtBlobId: string | undefined;
      let coverArtUrl: string | undefined;
      let accentColor = '#283630';

      if (data.coverFile) {
        coverArtBlobId = createId('cov');
        await saveCoverBlob(coverArtBlobId, data.coverFile);
        const objectUrl = URL.createObjectURL(data.coverFile);
        coverObjectUrlsRef.current.set(coverArtBlobId, objectUrl);
        coverArtUrl = objectUrl;
        accentColor = await extractDominantColor(objectUrl);
      }

      const now = Date.now();
      const persisted: Playlist = {
        id,
        name: data.name.trim() || 'Untitled Playlist',
        description: data.description.trim(),
        coverArtBlobId,
        coverArtUrl: undefined,
        accentColor,
        trackIds: [],
        createdAt: now,
        updatedAt: now,
      };
      await savePlaylist(persisted);

      const hydrated: Playlist = { ...persisted, coverArtUrl };
      setPlaylists((prev) => {
        const next = [hydrated, ...prev];
        void refreshStorageInfo(tracks, next);
        return next;
      });
      showToast(`Created "${hydrated.name}".`, 'success');
      return hydrated;
    },
    [refreshStorageInfo, showToast, tracks]
  );

  const updatePlaylistDetails = useCallback(
    async (
      id: string,
      data: {
        name: string;
        description: string;
        coverFile?: File | null;
        removeCover?: boolean;
      }
    ): Promise<Playlist | null> => {
      const existing = playlists.find((p) => p.id === id);
      if (!existing) return null;

      let nextBlobId = existing.coverArtBlobId;
      let nextCoverUrl = existing.coverArtUrl;
      let nextAccent = existing.accentColor;

      if (data.removeCover) {
        if (existing.coverArtBlobId) {
          await deleteCoverBlob(existing.coverArtBlobId);
          revokeCoverUrl(existing.coverArtBlobId);
        }
        nextBlobId = undefined;
        nextCoverUrl = undefined;
        nextAccent = '#283630';
      }

      if (data.coverFile) {
        if (existing.coverArtBlobId) {
          await deleteCoverBlob(existing.coverArtBlobId);
          revokeCoverUrl(existing.coverArtBlobId);
        }
        nextBlobId = createId('cov');
        await saveCoverBlob(nextBlobId, data.coverFile);
        const objectUrl = URL.createObjectURL(data.coverFile);
        coverObjectUrlsRef.current.set(nextBlobId, objectUrl);
        nextCoverUrl = objectUrl;
        nextAccent = await extractDominantColor(objectUrl);
      }

      const persisted: Playlist = {
        ...existing,
        name: data.name.trim() || existing.name,
        description: data.description.trim(),
        coverArtBlobId: nextBlobId,
        coverArtUrl: nextBlobId ? undefined : nextCoverUrl,
        accentColor: nextAccent,
        updatedAt: Date.now(),
      };
      await savePlaylist(persisted);

      const hydrated: Playlist = { ...persisted, coverArtUrl: nextCoverUrl };
      setPlaylists((prev) => prev.map((p) => (p.id === id ? hydrated : p)));
      showToast('Playlist saved.', 'success');
      return hydrated;
    },
    [playlists, revokeCoverUrl, showToast]
  );

  const deletePlaylist = useCallback(
    async (id: string) => {
      const target = playlists.find((p) => p.id === id);
      if (!target) return;
      await deletePlaylistById(id, target.coverArtBlobId);
      revokeCoverUrl(target.coverArtBlobId);
      const next = playlists.filter((p) => p.id !== id);
      setPlaylists(next);
      await refreshStorageInfo(tracks, next);
      showToast(`Deleted playlist "${target.name}".`);
    },
    [playlists, refreshStorageInfo, revokeCoverUrl, showToast, tracks]
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const playlist = playlists.find((p) => p.id === playlistId);
      if (!playlist) return;
      if (playlist.trackIds.includes(trackId)) {
        showToast(`Already in "${playlist.name}".`);
        return;
      }
      const nextTrackIds = [...playlist.trackIds, trackId];
      const persisted: Playlist = {
        ...playlist,
        trackIds: nextTrackIds,
        coverArtUrl: playlist.coverArtBlobId ? undefined : playlist.coverArtUrl,
        updatedAt: Date.now(),
      };
      await savePlaylist(persisted);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, trackIds: nextTrackIds, updatedAt: persisted.updatedAt }
            : p
        )
      );
      showToast(`Added to "${playlist.name}".`, 'success');
    },
    [playlists, showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const playlist = playlists.find((p) => p.id === playlistId);
      if (!playlist) return;
      const nextTrackIds = playlist.trackIds.filter((tid) => tid !== trackId);
      const persisted: Playlist = {
        ...playlist,
        trackIds: nextTrackIds,
        coverArtUrl: playlist.coverArtBlobId ? undefined : playlist.coverArtUrl,
        updatedAt: Date.now(),
      };
      await savePlaylist(persisted);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, trackIds: nextTrackIds, updatedAt: persisted.updatedAt }
            : p
        )
      );
      showToast(`Removed from "${playlist.name}".`);
    },
    [playlists, showToast]
  );

  const reorderPlaylistTracks = useCallback(
    async (playlistId: string, trackIds: string[]) => {
      const playlist = playlists.find((p) => p.id === playlistId);
      if (!playlist) return;
      const persisted: Playlist = {
        ...playlist,
        trackIds,
        coverArtUrl: playlist.coverArtBlobId ? undefined : playlist.coverArtUrl,
        updatedAt: Date.now(),
      };
      await savePlaylist(persisted);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, trackIds, updatedAt: persisted.updatedAt } : p
        )
      );
    },
    [playlists]
  );

  const importMetadataJson = useCallback(
    async (data: LibraryExportData) => {
      if (!data || !Array.isArray(data.playlists)) {
        throw new Error('Invalid playlist JSON format.');
      }
      const existingTrackIds = new Set(tracks.map((t) => t.id));
      let importedPlaylists = 0;

      for (const rawPl of data.playlists) {
        if (!rawPl.name) continue;
        const id = rawPl.id || createId('pl');
        const validIds = Array.isArray(rawPl.trackIds)
          ? rawPl.trackIds.filter((tid) => existingTrackIds.has(tid))
          : [];
        const pl: Playlist = {
          id,
          name: String(rawPl.name).slice(0, 120),
          description: typeof rawPl.description === 'string' ? rawPl.description.slice(0, 400) : '',
          coverArtUrl: undefined,
          accentColor: typeof rawPl.accentColor === 'string' ? rawPl.accentColor : '#283630',
          trackIds: validIds,
          createdAt: typeof rawPl.createdAt === 'number' ? rawPl.createdAt : Date.now(),
          updatedAt: Date.now(),
        };
        await savePlaylist(pl);
        importedPlaylists += 1;
      }

      if (Array.isArray(data.trackMetadata)) {
        for (const meta of data.trackMetadata) {
          const existing = tracks.find((t) => t.id === meta.id);
          if (!existing) continue;
          const updated: Track = {
            ...existing,
            title: meta.title || existing.title,
            artist: meta.artist || existing.artist,
            album: meta.album || existing.album,
            genre: meta.genre || existing.genre,
            year: meta.year ?? existing.year,
            isLiked: typeof meta.isLiked === 'boolean' ? meta.isLiked : existing.isLiked,
            lyrics: meta.lyrics ?? existing.lyrics,
            notes: meta.notes ?? existing.notes,
            coverArtUrl: existing.coverArtBlobId ? undefined : existing.coverArtUrl,
          };
          await updateTrack(updated);
        }
      }

      await loadLibrary();
      showToast(
        `Imported ${importedPlaylists} playlist${importedPlaylists === 1 ? '' : 's'}.`,
        'success'
      );
    },
    [loadLibrary, showToast, tracks]
  );

  const clearAllData = useCallback(async () => {
    coverObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    coverObjectUrlsRef.current.clear();
    await clearAllDatabaseData();
    setTracks([]);
    setPlaylists([]);
    setHistory([]);
    await refreshStorageInfo([], []);
    showToast('All local songs and playlists cleared.');
  }, [refreshStorageInfo, showToast]);

  const value = useMemo<LibraryContextValue>(
    () => ({
      tracks,
      playlists,
      history,
      isLoading,
      storageInfo,
      toasts,
      dismissToast,
      showToast,
      getTrackById,
      addUploadedTrack,
      updateTrackDetails,
      deleteTrack,
      downloadTrack,
      downloadTracks,
      toggleLike,
      recordTrackPlay,
      createPlaylist,
      updatePlaylistDetails,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      reorderPlaylistTracks,
      importMetadataJson,
      clearAllData,
      refreshStorageInfo,
    }),
    [
      tracks,
      playlists,
      history,
      isLoading,
      storageInfo,
      toasts,
      dismissToast,
      showToast,
      getTrackById,
      addUploadedTrack,
      updateTrackDetails,
      deleteTrack,
      downloadTrack,
      downloadTracks,
      toggleLike,
      recordTrackPlay,
      createPlaylist,
      updatePlaylistDetails,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      reorderPlaylistTracks,
      importMetadataJson,
      clearAllData,
      refreshStorageInfo,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return ctx;
}
