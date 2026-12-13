import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchHomeBootstrap } from './api';
import { useWatchlist } from '@/src/hooks/useWatchlist';

const HOME_STALE_TIME = 10 * 60 * 1000;

export function useHomeData(enabled: boolean) {
  const { watchlist, watched } = useWatchlist();
  const bootstrap = useQuery({
    queryKey: ['home-bootstrap'],
    queryFn: fetchHomeBootstrap,
    enabled,
    staleTime: HOME_STALE_TIME,
  });

  const watchedIds = useMemo(() => new Set(watched.map((entry) => entry.movieId)), [watched]);
  const continueEntries = useMemo(
    () =>
      watchlist
        .filter((entry) => !watchedIds.has(entry.movieId))
        .sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt)),
    [watchlist, watchedIds]
  );

  return { bootstrap, continueEntries };
}
