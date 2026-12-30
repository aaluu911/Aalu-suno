import {
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import type { LibraryExportData } from '../types/music';
import {
  buildExportPayload,
  formatBytes,
  triggerJsonDownload,
} from '../utils/format';

export function SettingsPage() {
  const {
    tracks,
    playlists,
    storageInfo,
    refreshStorageInfo,
    importMetadataJson,
    restoreDemoLibrary,
    clearAllData,
    showToast,
  } = useLibrary();
  const { resetPlayer } = usePlayer();

  const [confirmClear, setConfirmClear] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void refreshStorageInfo();
  }, [refreshStorageInfo]);

  const totalLocalStored = storageInfo.audioBytes + storageInfo.coverBytes;
  const usageRatio =
    storageInfo.quotaBytes > 0
      ? Math.min(100, (storageInfo.usageBytes / storageInfo.quotaBytes) * 100)
      : 0;

  const handleExport = () => {
    const payload = buildExportPayload(tracks, playlists);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerJsonDownload(`soundwave-playlists-${stamp}.json`, payload);
    showToast('Exported playlist metadata JSON.', 'success');
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setBusyAction('import');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as LibraryExportData;
      await importMetadataJson(parsed);
    } catch {
      showToast('Invalid JSON file. Please pick a Soundwave export.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreDemo = async () => {
    setBusyAction('demo');
    try {
      await restoreDemoLibrary();
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAll = async () => {
    setBusyAction('clear');
    try {
      resetPlayer();
      await clearAllData();
      setConfirmClear(false);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="px-4 md:px-6 pt-3 pb-14 max-w-3xl space-y-8 sw-panel-enter">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-sm text-[#B3B3B3] mt-1">
          Manage local browser storage, playlist backups, and keyboard shortcuts.
        </p>
      </div>

      {/* Storage Usage */}
      <section className="rounded-xl bg-[#181818] p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#242424] text-[#1DB954] flex items-center justify-center shrink-0">
              <HardDrive size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Local Storage Usage</h2>
              <p className="text-xs text-[#B3B3B3]">
                Audio files and cover artwork stored in IndexedDB on this device
              </p>
            </div>
          </div>
          <span className="text-sm font-mono font-semibold text-white tabular-nums shrink-0">
            {formatBytes(totalLocalStored)}
          </span>
        </div>

        {/* Storage bar */}
        <div className="space-y-2">
          <div className="h-2 w-full rounded-full bg-[#2a2a2a] overflow-hidden">
            <div
              style={{ width: `${Math.max(storageInfo.audioBytes > 0 ? 2 : 0, usageRatio)}%` }}
              className="h-full bg-[#1DB954] transition-all duration-300"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B3B3B3] tabular-nums">
            <span>
              Browser usage: {formatBytes(storageInfo.usageBytes)}
              {storageInfo.quotaBytes > 0
                ? ` of ${formatBytes(storageInfo.quotaBytes)} estimated quota`
                : ''}
            </span>
            <span>
              {storageInfo.trackCount} {storageInfo.trackCount === 1 ? 'song' : 'songs'} ·{' '}
              {storageInfo.playlistCount}{' '}
              {storageInfo.playlistCount === 1 ? 'playlist' : 'playlists'}
            </span>
          </div>
        </div>

        {/* Breakdown grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-white/[0.08]">
          <div>
            <p className="text-xs text-[#B3B3B3]">Audio Blobs</p>
            <p className="text-base font-bold font-mono text-white mt-0.5 tabular-nums">
              {formatBytes(storageInfo.audioBytes)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#B3B3B3]">Cover Images</p>
            <p className="text-base font-bold font-mono text-white mt-0.5 tabular-nums">
              {formatBytes(storageInfo.coverBytes)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#B3B3B3]">Storage Engine</p>
            <p className="text-base font-bold text-white mt-0.5">IndexedDB</p>
          </div>
        </div>
      </section>

      {/* Export / Import JSON */}
      <section className="rounded-xl bg-[#181818] p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">Playlist Backup & Restore</h2>
          <p className="text-xs text-[#B3B3B3] mt-1">
            Export your playlists and track metadata as JSON, or import a previous backup. (Audio binary files stay in this browser.)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold hover:scale-[1.02] transition-transform cursor-pointer"
          >
            <Download size={15} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            disabled={busyAction === 'import'}
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/25 hover:border-white text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload size={15} />
            <span>{busyAction === 'import' ? 'Importing...' : 'Import JSON'}</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              void handleImportFile(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={busyAction === 'demo'}
            onClick={() => void handleRestoreDemo()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/25 hover:border-white text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} />
            <span>{busyAction === 'demo' ? 'Restoring...' : 'Restore Demo Tracks'}</span>
          </button>
        </div>
      </section>

      {/* Keyboard shortcuts reference */}
      <section className="rounded-xl bg-[#181818] p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Keyboard Shortcuts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
          {[
            ['Space', 'Play / Pause'],
            ['Left / Right Arrow', 'Seek -5s / +5s'],
            ['Up / Down Arrow', 'Volume +5% / -5%'],
            ['M', 'Mute / Unmute'],
            ['S', 'Toggle Shuffle'],
          ].map(([key, action]) => (
            <div
              key={key}
              className="flex items-center justify-between py-1.5 border-b border-white/[0.06]"
            >
              <span className="text-[#B3B3B3]">{action}</span>
              <kbd className="px-2 py-0.5 rounded bg-[#282828] text-xs font-mono text-white">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      {/* Clear data */}
      <section className="rounded-xl bg-[#181818] border border-red-500/20 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">Clear Cached Library Data</h2>
          <p className="text-xs text-[#B3B3B3] mt-1">
            Permanently deletes all uploaded songs, cover art, playlists, and listening history stored in this browser.
          </p>
        </div>

        {confirmClear ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busyAction === 'clear'}
              onClick={() => void handleClearAll()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Trash2 size={14} />
              <span>{busyAction === 'clear' ? 'Clearing...' : 'Yes, delete everything'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-4 py-2 text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-500/40 text-red-300 hover:bg-red-500/15 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>Clear All Local Data</span>
          </button>
        )}
      </section>
    </div>
  );
}
