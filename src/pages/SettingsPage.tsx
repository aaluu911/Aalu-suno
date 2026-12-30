import {
  Activity,
  Download,
  HardDrive,
  Palette,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ThemePreviewCard } from '../components/ThemeSwitcherModal';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { THEME_OPTIONS, useTheme } from '../context/ThemeContext';
import type { BoomIntensity, LibraryExportData } from '../types/music';
import {
  buildExportPayload,
  formatBytes,
  triggerJsonDownload,
} from '../utils/format';

const BOOST_OPTIONS: ReadonlyArray<{ value: BoomIntensity; label: string; hint: string }> = [
  { value: 'off', label: 'Off', hint: 'Clean ripple visual only' },
  { value: 'subtle', label: 'Subtle', hint: 'Gentle 90Hz bass punch' },
  { value: 'heavy', label: 'Heavy', hint: 'Deep lowshelf + sub thump' },
];

export function SettingsPage() {
  const {
    tracks,
    playlists,
    storageInfo,
    refreshStorageInfo,
    importMetadataJson,
    clearAllData,
    showToast,
  } = useLibrary();
  const {
    resetPlayer,
    beatSyncEnabled,
    setBeatSyncEnabled,
    boomIntensity,
    setBoomIntensity,
    prefersReducedMotion,
  } = usePlayer();
  const { theme, setTheme } = useTheme();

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
    triggerJsonDownload(`aaluusync-playlists-${stamp}.json`, payload);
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
      showToast('Invalid JSON file. Please pick an aaluusync export.', 'error');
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
    <div className="px-4 md:px-6 pt-3 pb-14 max-w-4xl space-y-8 sw-panel-enter">
      <div>
        <h1
          className="text-3xl font-bold tracking-tight"
          style={{ color: 'var(--sw-text)' }}
        >
          Settings
        </h1>
        <p
          className="text-sm mt-1"
          style={{ color: 'var(--sw-text-secondary)' }}
        >
          Customize your visual theme, monitor IndexedDB storage, and manage backups.
        </p>
      </div>

      {/* Theme Switcher Grid */}
      <section className="sw-elevated rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: 'var(--sw-accent-soft)',
              color: 'var(--sw-accent)',
            }}
          >
            <Palette size={20} />
          </div>
          <div>
            <h2
              className="text-lg font-bold"
              style={{ color: 'var(--sw-text)' }}
            >
              Appearance & Themes
            </h2>
            <p
              className="text-xs"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              Choose from 6 palettes. Your preference is saved in localStorage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {THEME_OPTIONS.map((option) => (
            <ThemePreviewCard
              key={option.id}
              option={option}
              selected={theme === option.id}
              onSelect={() => setTheme(option.id)}
            />
          ))}
        </div>
      </section>

      {/* Audio-Reactive Boom Effects */}
      <section className="sw-elevated rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: 'var(--sw-accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Activity size={20} />
            </div>
            <div>
              <h2
                className="text-lg font-bold"
                style={{ color: 'var(--sw-text)' }}
              >
                Audio-Reactive Boom Effects
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Real-time bass detection, theme-matched visual pulses, and click-to-boom punch.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={beatSyncEnabled}
            aria-label={`Beat Sync Effects: ${beatSyncEnabled ? 'On' : 'Off'}`}
            onClick={() => setBeatSyncEnabled(!beatSyncEnabled)}
            className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer"
            style={{
              background: beatSyncEnabled
                ? 'var(--accent-primary)'
                : 'var(--sw-track-rail)',
            }}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                beatSyncEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-4"
          style={{ borderTop: '1px solid var(--sw-border)' }}
        >
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--sw-text)' }}>
              Beat Sync Effects
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--sw-text-secondary)' }}>
              {beatSyncEnabled ? 'On' : 'Off'} — toggle reactive artwork pulsing, glow rings, and live equalizer bars.
            </p>
          </div>
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{
              background: beatSyncEnabled
                ? 'var(--sw-accent-soft)'
                : 'var(--sw-surface-subtle)',
              color: beatSyncEnabled
                ? 'var(--accent-primary)'
                : 'var(--sw-text-secondary)',
            }}
          >
            {beatSyncEnabled ? 'On' : 'Off'}
          </span>
        </div>

        <div
          className="space-y-2.5 pt-4"
          style={{ borderTop: '1px solid var(--sw-border)' }}
        >
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--sw-text)' }}>
              Boom Boost
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--sw-text-secondary)' }}>
              Controls the low-frequency audio punch triggered when you click album artwork or press Boom.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {BOOST_OPTIONS.map((opt) => {
              const selected = boomIntensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBoomIntensity(opt.value)}
                  aria-pressed={selected}
                  className="text-left rounded-lg p-3 transition-colors cursor-pointer"
                  style={{
                    background: selected
                      ? 'var(--sw-accent-soft)'
                      : 'var(--sw-surface-subtle)',
                    border: selected
                      ? '1px solid var(--accent-primary)'
                      : '1px solid var(--sw-border)',
                  }}
                >
                  <p
                    className="text-sm font-bold"
                    style={{
                      color: selected ? 'var(--accent-primary)' : 'var(--sw-text)',
                    }}
                  >
                    {opt.label}
                  </p>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: 'var(--sw-text-secondary)' }}
                  >
                    {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {prefersReducedMotion && (
          <p
            className="text-xs rounded-lg px-3.5 py-2.5"
            style={{
              background: 'var(--sw-surface-subtle)',
              color: 'var(--sw-text-secondary)',
              border: '1px solid var(--sw-border)',
            }}
          >
            Reduced motion is enabled in your system preferences, so beat-synced animations are automatically paused for accessibility.
          </p>
        )}
      </section>

      {/* Storage Usage */}
      <section className="sw-elevated rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: 'var(--sw-accent-soft)',
                color: 'var(--sw-accent)',
              }}
            >
              <HardDrive size={20} />
            </div>
            <div>
              <h2
                className="text-lg font-bold"
                style={{ color: 'var(--sw-text)' }}
              >
                Local Storage Usage
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--sw-text-secondary)' }}
              >
                Uploaded audio files and cover artwork stored in IndexedDB on this device
              </p>
            </div>
          </div>
          <span
            className="text-sm font-mono font-semibold tabular-nums shrink-0"
            style={{ color: 'var(--sw-text)' }}
          >
            {formatBytes(totalLocalStored)}
          </span>
        </div>

        <div className="space-y-2">
          <div
            className="h-2 w-full rounded-full overflow-hidden"
            style={{ background: 'var(--sw-track-rail)' }}
          >
            <div
              style={{
                width: `${Math.max(storageInfo.audioBytes > 0 ? 2 : 0, usageRatio)}%`,
                background: 'var(--sw-accent)',
              }}
              className="h-full transition-all duration-300"
            />
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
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

        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3"
          style={{ borderTop: '1px solid var(--sw-border)' }}
        >
          <div>
            <p className="text-xs" style={{ color: 'var(--sw-text-secondary)' }}>
              Audio Blobs
            </p>
            <p
              className="text-base font-bold font-mono mt-0.5 tabular-nums"
              style={{ color: 'var(--sw-text)' }}
            >
              {formatBytes(storageInfo.audioBytes)}
            </p>
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--sw-text-secondary)' }}>
              Cover Images
            </p>
            <p
              className="text-base font-bold font-mono mt-0.5 tabular-nums"
              style={{ color: 'var(--sw-text)' }}
            >
              {formatBytes(storageInfo.coverBytes)}
            </p>
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--sw-text-secondary)' }}>
              Storage Engine
            </p>
            <p
              className="text-base font-bold mt-0.5"
              style={{ color: 'var(--sw-text)' }}
            >
              IndexedDB
            </p>
          </div>
        </div>
      </section>

      {/* Export / Import JSON */}
      <section className="sw-elevated rounded-xl p-6 space-y-4">
        <div>
          <h2
            className="text-lg font-bold"
            style={{ color: 'var(--sw-text)' }}
          >
            Playlist Backup & Restore
          </h2>
          <p
            className="text-xs mt-1"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            Export your playlists and track metadata as JSON, or import a previous backup. To back up actual audio files, use the Download button on each song or playlist.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            style={{
              background: 'var(--sw-cta-bg)',
              color: 'var(--sw-cta-text)',
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold hover:scale-[1.02] transition-transform cursor-pointer"
          >
            <Download size={15} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            disabled={busyAction === 'import'}
            onClick={() => importInputRef.current?.click()}
            style={{
              border: '1px solid var(--sw-border-strong)',
              color: 'var(--sw-text)',
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold hover:bg-[var(--sw-surface-subtle)] transition-colors cursor-pointer disabled:opacity-50"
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
        </div>
      </section>

      {/* Keyboard shortcuts reference */}
      <section className="sw-elevated rounded-xl p-6 space-y-4">
        <h2
          className="text-lg font-bold"
          style={{ color: 'var(--sw-text)' }}
        >
          Keyboard Shortcuts
        </h2>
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
              className="flex items-center justify-between py-1.5"
              style={{ borderBottom: '1px solid var(--sw-border)' }}
            >
              <span style={{ color: 'var(--sw-text-secondary)' }}>{action}</span>
              <kbd
                className="px-2 py-0.5 rounded text-xs font-mono"
                style={{
                  background: 'var(--sw-surface-subtle)',
                  color: 'var(--sw-text)',
                  border: '1px solid var(--sw-border)',
                }}
              >
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      {/* Clear data */}
      <section className="sw-elevated rounded-xl border-red-500/25 p-6 space-y-4">
        <div>
          <h2
            className="text-lg font-bold"
            style={{ color: 'var(--sw-text)' }}
          >
            Clear Cached Library Data
          </h2>
          <p
            className="text-xs mt-1"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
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
              style={{ color: 'var(--sw-text-secondary)' }}
              className="px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-500/40 text-red-400 hover:bg-red-500/15 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>Clear All Local Data</span>
          </button>
        )}
      </section>
    </div>
  );
}
