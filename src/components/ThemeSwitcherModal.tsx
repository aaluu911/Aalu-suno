import { Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { THEME_OPTIONS, useTheme, type ThemeOption } from '../context/ThemeContext';

interface ThemeCardProps {
  option: ThemeOption;
  selected: boolean;
  onSelect: () => void;
}

export function ThemePreviewCard({ option, selected, onSelect }: ThemeCardProps) {
  const { preview } = option;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group relative flex flex-col text-left rounded-xl p-2.5 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      style={{
        background: 'var(--sw-elevated)',
        border: selected
          ? `2px solid var(--sw-accent)`
          : `1px solid var(--sw-border)`,
      }}
    >
      {/* Miniature live UI preview */}
      <div
        className="w-full h-24 rounded-lg p-2 flex flex-col justify-between overflow-hidden relative"
        style={{
          background: preview.canvas,
          border: `1px solid ${preview.border}`,
        }}
      >
        <div className="flex items-center gap-1.5 h-full">
          {/* Mini sidebar */}
          <div
            className="w-6 h-full rounded-[4px] p-1 flex flex-col gap-1"
            style={{
              background: preview.surface,
              border: `1px solid ${preview.border}`,
            }}
          >
            <span
              className="w-full h-1.5 rounded-full"
              style={{ background: preview.accent }}
            />
            <span
              className="w-full h-1 rounded-full opacity-55"
              style={{ background: preview.muted }}
            />
            <span
              className="w-4/5 h-1 rounded-full opacity-40"
              style={{ background: preview.muted }}
            />
          </div>

          {/* Mini content area */}
          <div
            className="flex-1 h-full rounded-[4px] p-1.5 flex flex-col justify-between"
            style={{
              background: preview.surface,
              border: `1px solid ${preview.border}`,
            }}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className="w-10 h-1.5 rounded-full"
                style={{ background: preview.text }}
              />
              <span
                className="w-3.5 h-3.5 rounded-full flex items-center justify-center"
                style={{ background: preview.accent }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1">
              <span
                className="h-6 rounded-[3px]"
                style={{ background: preview.card }}
              />
              <span
                className="h-6 rounded-[3px]"
                style={{ background: preview.card }}
              />
              <span
                className="h-6 rounded-[3px]"
                style={{
                  background: preview.accentSecondary,
                  opacity: 0.72,
                }}
              />
            </div>

            {/* Mini seek bar */}
            <div
              className="w-full h-1 rounded-full overflow-hidden"
              style={{ background: preview.card }}
            >
              <div
                className="h-full w-3/5 rounded-full"
                style={{ background: preview.accent }}
              />
            </div>
          </div>
        </div>

        {selected && (
          <span
            className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center shadow-md"
            style={{
              background: 'var(--sw-accent)',
              color: 'var(--sw-accent-contrast)',
            }}
          >
            <Check size={12} strokeWidth={3} />
          </span>
        )}
      </div>

      {/* Label + swatches */}
      <div className="flex items-center justify-between gap-2 mt-2.5 px-0.5">
        <div className="min-w-0">
          <p
            className="text-sm font-bold truncate"
            style={{ color: 'var(--sw-text)' }}
          >
            {option.name}
          </p>
          <p
            className="text-xs truncate"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            {option.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span
            className="w-3 h-3 rounded-full border border-black/15"
            style={{ background: preview.accent }}
          />
          <span
            className="w-3 h-3 rounded-full border border-black/15"
            style={{ background: preview.accentSecondary }}
          />
        </div>
      </div>
    </button>
  );
}

export function ThemeSwitcherModal() {
  const { theme, setTheme, themeModalOpen, closeThemeModal } = useTheme();

  useEffect(() => {
    if (!themeModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeThemeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [themeModalOpen, closeThemeModal]);

  if (!themeModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose theme"
      onClick={closeThemeModal}
      style={{ background: 'var(--sw-overlay)' }}
      className="fixed inset-0 z-[105] flex items-center justify-center p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sw-modal sw-panel-enter w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden"
      >
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--sw-border)' }}
        >
          <div>
            <h2
              className="text-lg font-bold"
              style={{ color: 'var(--sw-text)' }}
            >
              Appearance & Themes
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--sw-text-secondary)' }}
            >
              Pick an aesthetic palette. Saved automatically on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={closeThemeModal}
            aria-label="Close theme picker"
            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            style={{ color: 'var(--sw-text-secondary)' }}
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {THEME_OPTIONS.map((option) => (
            <ThemePreviewCard
              key={option.id}
              option={option}
              selected={theme === option.id}
              onSelect={() => setTheme(option.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
