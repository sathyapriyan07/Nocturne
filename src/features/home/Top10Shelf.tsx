import { Shelf } from './Shelf';
import { PosterCard } from './PosterCard';
import { fetchTrendingTopTen, type HomeMovie } from './api';

export function Top10Shelf({ overlap = false }: { overlap?: boolean }) {
  return (
    <Shelf<HomeMovie>
      title="Trending"
      href="/search?sort=popularity"
      queryKey={['home-trending-top-ten']}
      queryFn={fetchTrendingTopTen}
      cardWidth={208}
      shape="poster"
      overlap={overlap}
      skeletonImageWidth={168}
      skeletonImageOffset={40}
      renderItem={(movie, index) => (
        <div className="relative w-[208px] shrink-0 pl-10">
          <span className="sr-only">#{index + 1} trending</span>
          <span
            aria-hidden="true"
            className="absolute bottom-8 left-0 z-0 font-display text-[96px] font-extrabold leading-[0.8] text-[var(--page-bg)] [-webkit-text-stroke:2px_var(--ink-dim)]"
          >
            {index + 1}
          </span>
          <div className="relative z-10">
            <PosterCard movie={movie} />
          </div>
        </div>
      )}
    />
  );
}
