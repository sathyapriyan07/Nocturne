import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import type { MovieRow } from '@/src/types/database';

interface HeroProps {
  movie: MovieRow;
  ambientColor: string;
  hasTrailer: boolean;
  onPlayTrailer: () => void;
}

export function Hero({ movie, ambientColor, hasTrailer, onPlayTrailer }: HeroProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const parallaxImageRef = useRef<HTMLImageElement>(null);
  const backdropUrl = tmdbImageUrl(movie.backdrop_path, 'w1280');
  const fallbackPosterUrl = tmdbImageUrl(movie.poster_path, 'w500');

  useEffect(() => {
    const image = parallaxImageRef.current;
    if (!image || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const updatePosition = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollOffset = window.scrollY;
        const overscroll = Math.max(0, -scrollOffset);
        const translateY = scrollOffset * 0.6;
        const scale = 1.04 + Math.min(overscroll / 1000, 0.06);
        image.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [movie.id]);

  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate('/');
  };

  return (
    <section
      aria-label={`${movie.title} movie artwork`}
      className="relative h-[62vh] min-h-[360px] max-h-[560px] w-full overflow-hidden bg-[var(--page-bg)] md:h-[70vh] md:min-h-[500px] md:max-h-[760px]"
    >
      {backdropUrl ? (
        <img
          ref={parallaxImageRef}
          src={backdropUrl}
          srcSet={backdropSrcSet(movie.backdrop_path)}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          decoding="async"
          loading="eager"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full scale-[1.04] object-cover object-[center_20%] will-change-transform"
        />
      ) : fallbackPosterUrl ? (
        <img
          ref={parallaxImageRef}
          src={fallbackPosterUrl}
          alt=""
          aria-hidden="true"
          decoding="async"
          loading="eager"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
        />
      ) : (
        <div className="absolute inset-0 bg-[var(--bg-elevated)]" />
      )}

      <div className="movie-hero-ambient pointer-events-none absolute inset-0" style={{ '--ambient': ambientColor } as CSSProperties} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] bg-[linear-gradient(to_bottom,transparent_0%,color-mix(in_srgb,var(--page-bg)_42%,transparent)_38%,var(--page-bg)_100%)]" />

      <div className="absolute inset-x-0 top-0 z-10 px-4 pt-[max(env(safe-area-inset-top),16px)] sm:px-6">
        <button
          type="button"
          aria-label="Go back"
          onClick={goBack}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white shadow-md transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>

      {hasTrailer && (
        <button
          type="button"
          aria-label={`Play trailer for ${movie.title}`}
          onClick={onPlayTrailer}
          className="absolute left-1/2 top-[42%] z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white shadow-lg transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 md:h-16 md:w-16"
        >
          <Play className="ml-0.5 h-6 w-6 fill-current" />
        </button>
      )}
    </section>
  );
}
