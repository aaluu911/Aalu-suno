import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeId =
  | 'obsidian'
  | 'pastel'
  | 'cyberpunk'
  | 'vinyl'
  | 'glass'
  | 'matcha';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  subtitle: string;
  isLight?: boolean;
  preview: {
    canvas: string;
    surface: string;
    card: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
    accentSecondary: string;
  };
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'obsidian',
    name: 'Midnight Obsidian',
    subtitle: 'Classic Dark',
    preview: {
      canvas: '#000000',
      surface: '#121212',
      card: '#1E1E1E',
      border: 'rgba(255,255,255,0.12)',
      text: '#FFFFFF',
      muted: '#B3B3B3',
      accent: '#1DB954',
      accentSecondary: '#1ED760',
    },
  },
  {
    id: 'pastel',
    name: 'Soft Pastel',
    subtitle: 'Lo-Fi Dream',
    isLight: true,
    preview: {
      canvas: '#FFF8F6',
      surface: '#FFFFFF',
      card: '#FCEEEB',
      border: 'rgba(61,44,46,0.14)',
      text: '#3D2C2E',
      muted: '#7A6063',
      accent: '#E58C8A',
      accentSecondary: '#F2B5A7',
    },
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    subtitle: 'Electric Synth',
    preview: {
      canvas: '#090A14',
      surface: '#121426',
      card: '#1D2040',
      border: 'rgba(0,240,255,0.28)',
      text: '#F3F7FF',
      muted: '#98E6F0',
      accent: '#FF2A85',
      accentSecondary: '#00F0FF',
    },
  },
  {
    id: 'vinyl',
    name: 'Retro Vinyl',
    subtitle: 'Warm Vintage',
    preview: {
      canvas: '#1A1410',
      surface: '#261E18',
      card: '#352920',
      border: 'rgba(243,232,210,0.14)',
      text: '#F3E8D2',
      muted: '#C7B59A',
      accent: '#D99B26',
      accentSecondary: '#B86F33',
    },
  },
  {
    id: 'glass',
    name: 'Glassmorphism Frost',
    subtitle: 'Ocean Slate',
    preview: {
      canvas: 'linear-gradient(135deg, #07131E 0%, #0E2438 100%)',
      surface: 'rgba(20,46,70,0.68)',
      card: 'rgba(56,189,248,0.18)',
      border: 'rgba(255,255,255,0.22)',
      text: '#F1F5F9',
      muted: '#B9D1E6',
      accent: '#38BDF8',
      accentSecondary: '#7DD3FC',
    },
  },
  {
    id: 'matcha',
    name: 'Matcha Forest',
    subtitle: 'Earthy Calm',
    preview: {
      canvas: '#0F1612',
      surface: '#17211B',
      card: '#233128',
      border: 'rgba(236,243,238,0.12)',
      text: '#ECF3EE',
      muted: '#AEC2B4',
      accent: '#7FB069',
      accentSecondary: '#A8C69F',
    },
  },
];

const THEME_STORAGE_KEY = 'soundwave_theme_v1';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  currentThemeOption: ThemeOption;
  themeModalOpen: boolean;
  openThemeModal: () => void;
  closeThemeModal: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_OPTIONS.some((t) => t.id === raw)) {
      return raw as ThemeId;
    }
  } catch {
    // Ignore storage issues
  }
  return 'obsidian';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => readStoredTheme());
  const [themeModalOpen, setThemeModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage issues
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
  }, []);

  const currentThemeOption = useMemo(
    () => THEME_OPTIONS.find((opt) => opt.id === theme) ?? THEME_OPTIONS[0],
    [theme]
  );

  const openThemeModal = useCallback(() => setThemeModalOpen(true), []);
  const closeThemeModal = useCallback(() => setThemeModalOpen(false), []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      currentThemeOption,
      themeModalOpen,
      openThemeModal,
      closeThemeModal,
    }),
    [theme, setTheme, currentThemeOption, themeModalOpen, openThemeModal, closeThemeModal]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
