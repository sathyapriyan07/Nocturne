import { useCallback, useEffect, useState } from 'react';

export interface WatchlistEntry {
  movieId: number;
  addedAt: string;
}

export interface WatchedEntry {
  movieId: number;
  watchedAt: string;
}

const WATCHLIST_KEY = 'reel:watchlist:v1';
const WATCHED_KEY = 'reel:watched:v1';
const SYNC_EVENT = 'reel:watchlist-sync';

function readStorage<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key } }));
}

export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() => readStorage<WatchlistEntry>(WATCHLIST_KEY));
  const [watched, setWatched] = useState<WatchedEntry[]>(() => readStorage<WatchedEntry>(WATCHED_KEY));

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === WATCHLIST_KEY || e.key === null) {
        setWatchlist(readStorage<WatchlistEntry>(WATCHLIST_KEY));
      }
      if (e.key === WATCHED_KEY || e.key === null) {
        setWatched(readStorage<WatchedEntry>(WATCHED_KEY));
      }
    };

    const handleCustomSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === WATCHLIST_KEY) {
        setWatchlist(readStorage<WatchlistEntry>(WATCHLIST_KEY));
      }
      if (!detail?.key || detail.key === WATCHED_KEY) {
        setWatched(readStorage<WatchedEntry>(WATCHED_KEY));
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(SYNC_EVENT, handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SYNC_EVENT, handleCustomSync);
    };
  }, []);

  const isInWatchlist = useCallback(
    (movieId: number) => watchlist.some((item) => item.movieId === movieId),
    [watchlist]
  );

  const isWatched = useCallback(
    (movieId: number) => watched.some((item) => item.movieId === movieId),
    [watched]
  );

  const addToWatchlist = useCallback((movieId: number) => {
    const current = readStorage<WatchlistEntry>(WATCHLIST_KEY);
    if (current.some((item) => item.movieId === movieId)) return;
    const next = [{ movieId, addedAt: new Date().toISOString() }, ...current];
    writeStorage(WATCHLIST_KEY, next);
  }, []);

  const removeFromWatchlist = useCallback((movieId: number) => {
    const current = readStorage<WatchlistEntry>(WATCHLIST_KEY);
    const next = current.filter((item) => item.movieId !== movieId);
    writeStorage(WATCHLIST_KEY, next);
  }, []);

  const toggleWatchlist = useCallback((movieId: number) => {
    const current = readStorage<WatchlistEntry>(WATCHLIST_KEY);
    if (current.some((item) => item.movieId === movieId)) {
      writeStorage(
        WATCHLIST_KEY,
        current.filter((item) => item.movieId !== movieId)
      );
      return false;
    } else {
      writeStorage(WATCHLIST_KEY, [{ movieId, addedAt: new Date().toISOString() }, ...current]);
      return true;
    }
  }, []);

  const toggleWatched = useCallback((movieId: number) => {
    const current = readStorage<WatchedEntry>(WATCHED_KEY);
    if (current.some((item) => item.movieId === movieId)) {
      writeStorage(
        WATCHED_KEY,
        current.filter((item) => item.movieId !== movieId)
      );
      return false;
    } else {
      writeStorage(WATCHED_KEY, [{ movieId, watchedAt: new Date().toISOString() }, ...current]);
      return true;
    }
  }, []);

  const exportJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        watchlist: readStorage<WatchlistEntry>(WATCHLIST_KEY),
        watched: readStorage<WatchedEntry>(WATCHED_KEY),
      },
      null,
      2
    );
  }, []);

  const importJson = useCallback((rawJson: string): { watchlistCount: number; watchedCount: number } => {
    const parsed = JSON.parse(rawJson);
    const incomingWatchlist: WatchlistEntry[] = Array.isArray(parsed?.watchlist)
      ? parsed.watchlist.filter((x: unknown): x is WatchlistEntry => {
          return (
            typeof x === 'object' &&
            x !== null &&
            typeof (x as WatchlistEntry).movieId === 'number' &&
            Number.isFinite((x as WatchlistEntry).movieId)
          );
        })
      : [];

    const incomingWatched: WatchedEntry[] = Array.isArray(parsed?.watched)
      ? parsed.watched.filter((x: unknown): x is WatchedEntry => {
          return (
            typeof x === 'object' &&
            x !== null &&
            typeof (x as WatchedEntry).movieId === 'number' &&
            Number.isFinite((x as WatchedEntry).movieId)
          );
        })
      : [];

    const existingWl = readStorage<WatchlistEntry>(WATCHLIST_KEY);
    const wlMap = new Map<number, WatchlistEntry>();
    for (const item of [...existingWl, ...incomingWatchlist]) {
      if (!wlMap.has(item.movieId)) {
        wlMap.set(item.movieId, {
          movieId: item.movieId,
          addedAt: typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
        });
      }
    }

    const existingWd = readStorage<WatchedEntry>(WATCHED_KEY);
    const wdMap = new Map<number, WatchedEntry>();
    for (const item of [...existingWd, ...incomingWatched]) {
      if (!wdMap.has(item.movieId)) {
        wdMap.set(item.movieId, {
          movieId: item.movieId,
          watchedAt: typeof item.watchedAt === 'string' ? item.watchedAt : new Date().toISOString(),
        });
      }
    }

    const mergedWl = Array.from(wlMap.values());
    const mergedWd = Array.from(wdMap.values());
    writeStorage(WATCHLIST_KEY, mergedWl);
    writeStorage(WATCHED_KEY, mergedWd);

    return { watchlistCount: mergedWl.length, watchedCount: mergedWd.length };
  }, []);

  return {
    watchlist,
    watched,
    isInWatchlist,
    isWatched,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
    toggleWatched,
    exportJson,
    importJson,
  };
}
