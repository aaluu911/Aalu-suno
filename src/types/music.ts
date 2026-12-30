export type RepeatMode = 'off' | 'all' | 'one';

export type LibraryFilter = 'all' | 'playlists' | 'artists' | 'albums';

export type SearchFilter = 'all' | 'songs' | 'artists' | 'albums' | 'playlists';

export type RightPanelTab = 'nowPlaying' | 'queue';

export type SortField = 'index' | 'title' | 'album' | 'dateAdded' | 'duration';

export type SortDirection = 'asc' | 'desc';

export type BoomIntensity = 'off' | 'subtle' | 'heavy';

export type RouteView =
  | { page: 'home' }
  | { page: 'search'; initialQuery?: string; initialGenre?: string }
  | { page: 'upload' }
  | { page: 'settings' }
  | { page: 'liked' }
  | { page: 'recent' }
  | { page: 'playlist'; id: string }
  | { page: 'album'; name: string }
  | { page: 'artist'; name: string };

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year?: number;
  duration: number;
  dateAdded: number;
  playCount: number;
  lastPlayed?: number;
  isLiked: boolean;
  likedAt?: number;
  coverArtUrl?: string;
  coverArtBlobId?: string;
  accentColor?: string;
  lyrics?: string;
  notes?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  isDemo?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverArtUrl?: string;
  coverArtBlobId?: string;
  accentColor?: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  id: string;
  trackId: string;
  playedAt: number;
}

export interface PlaybackPreferences {
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  lastTrackId: string | null;
  lastQueueIds: string[];
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  sidebarWidth: number;
  sidebarCollapsed: boolean;
  beatSyncEnabled: boolean;
  boomIntensity: BoomIntensity;
}

export interface LibraryExportData {
  version: number;
  exportedAt: string;
  playlists: Playlist[];
  trackMetadata: Array<
    Pick<
      Track,
      | 'id'
      | 'title'
      | 'artist'
      | 'album'
      | 'genre'
      | 'year'
      | 'duration'
      | 'isLiked'
      | 'playCount'
      | 'lyrics'
      | 'notes'
    >
  >;
}

export interface StorageBreakdown {
  usageBytes: number;
  quotaBytes: number;
  audioBytes: number;
  coverBytes: number;
  trackCount: number;
  playlistCount: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'default' | 'success' | 'error';
}
