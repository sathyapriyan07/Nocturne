import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'reel:theme';
const THEME_EVENT = 'reel:theme-change';

function getSystemIsDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

function resolveIsDark(mode: ThemeMode): boolean {
  return mode === 'dark' || (mode === 'system' && getSystemIsDark());
}

function readStoredMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // ignore
  }
  return 'system';
}

function applyThemeClass(mode: ThemeMode): void {
  const isDark = resolveIsDark(mode);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(readStoredMode);
  const [resolvedDark, setResolvedDark] = useState<boolean>(() => resolveIsDark(readStoredMode()));

  useEffect(() => {
    applyThemeClass(mode);
    setResolvedDark(resolveIsDark(mode));

    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      if (mode === 'system') {
        applyThemeClass('system');
        setResolvedDark(getSystemIsDark());
      }
    };
    const onThemeSync = () => {
      const next = readStoredMode();
      setMode(next);
      setResolvedDark(resolveIsDark(next));
    };

    media?.addEventListener('change', onMediaChange);
    window.addEventListener(THEME_EVENT, onThemeSync);
    window.addEventListener('storage', onThemeSync);
    return () => {
      media?.removeEventListener('change', onMediaChange);
      window.removeEventListener(THEME_EVENT, onThemeSync);
      window.removeEventListener('storage', onThemeSync);
    };
  }, [mode]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
    applyThemeClass(next);
    setMode(next);
    setResolvedDark(resolveIsDark(next));
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    const currentlyDark = resolveIsDark(mode);
    setTheme(currentlyDark ? 'light' : 'dark');
  }, [mode, setTheme]);

  return { mode, isDark: resolvedDark, setTheme, toggleTheme };
}
