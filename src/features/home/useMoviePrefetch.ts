import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchMovieDetail } from '@/src/features/movies/api';

export function useMoviePrefetch(movieId: number) {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: ['movie', movieId],
      queryFn: () => fetchMovieDetail(movieId),
      staleTime: 5 * 60 * 1000,
    });
  }, [movieId, queryClient]);
}
