import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Check, Settings } from 'lucide-react';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { formatRuntime, formatYear } from '@/src/lib/format';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { CoverflowCarousel, type CoverflowSlide } from '@/src/components/ui/coverflow-carousel';
import type { MovieCardData } from '@/src/types/database';

interface HeroProps {
  movies: MovieCardData[];
}

const FALLBACK_POSTER_DATA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="#18181b"/></svg>'
  );

export function Hero({ movies }: HeroProps) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [failedLogoPath, setFailedLogoPath] = useState<string | null>(null);
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const slides = useMemo<CoverflowSlide[]>(
    () =>
      movies.map((m) => ({
        src: tmdbImageUrl(m.poster_path || m.backdrop_path, 'w500') || FALLBACK_POSTER_DATA,
        alt: `${m.title} poster`,
        title: m.title,
        subtitle: formatYear(m.release_date) || undefined,
      })),
    [movies]
  );

  if (movies.length === 0) return null;

  const active = movies[index % movies.length];
  const backdropUrl = tmdbImageUrl(active.backdrop_path || active.poster_path, 'w1280');
  const backdropSet = active.backdrop_path ? backdropSrcSet(active.backdrop_path) : undefined;
  const logoUrl =
    active.logo_path && failedLogoPath !== active.logo_path
      ? tmdbImageUrl(active.logo_path, 'w500')
      : null;
  const year = formatYear(active.release_date);
  const runtime = formatRuntime(active.runtime);
  const rating = active.vote_average && active.vote_average > 0 ? active.vote_average.toFixed(1) : null;
  const inWatchlist = isInWatchlist(active.id);

  return (
    <section aria-label="Featured films" className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="relative overflow-hidden rounded-3xl bg-zinc-950 shadow-[var(--shadow-elevated)]">
        {/* Ambient blurred backdrop matching active Coverflow film */}
        {backdropUrl && (
          <img
            key={active.id}
            src={backdropUrl}
            srcSet={backdropSet}
            sizes="(max-width: 1200px) 100vw, 1200px"
            alt=""
            aria-hidden="true"
            decoding="async"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-40 blur-2xl transition-opacity duration-500"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/90" />

        <div className="relative z-10 flex flex-col items-center px-3 pt-4 pb-8 sm:px-8 sm:pt-6 sm:pb-10">
          {/* 3D Coverflow Hero Stage */}
          <CoverflowCarousel
            slides={slides}
            cardWidth="clamp(146px, 26vw, 224px)"
            cardAspect={2 / 3}
            rotate={42}
            depth={0.62}
            perspective={3.2}
            gap={0.08}
            showNavigation={movies.length > 1}
            showPagination={movies.length > 1}
            label="Featured films coverflow"
            onSlideChange={(nextIdx) => setIndex(nextIdx)}
            onSlideClick={(_, idx) => {
              const target = movies[idx];
              if (target) {
                navigate(moviePath(target.id, target.slug || target.title));
              }
            }}
            cardClassName="ring-1 ring-white/15"
          />

          {/* Active Featured Film Details */}
          <div className="mt-6 flex max-w-xl flex-col items-center text-center">
            <div className="mb-2 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-white/75 tabular-nums">
              <span>Featured</span>
              {year && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{year}</span>
                </>
              )}
              {runtime && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{runtime}</span>
                </>
              )}
              {rating && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>★ {rating}</span>
                </>
              )}
            </div>

            {logoUrl ? (
              <>
                <h1 className="sr-only">{active.title}</h1>
                <img
                  src={logoUrl}
                  alt={active.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedLogoPath(active.logo_path ?? null)}
                  className="max-h-16 w-auto max-w-[85%] object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] sm:max-h-24"
                />
              </>
            ) : (
              <h1 className="font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
                {active.title}
              </h1>
            )}

            {(active.overview || active.tagline) && (
              <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-white/80 sm:text-base">
                {active.overview || active.tagline}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={moviePath(active.id, active.slug || active.title)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-transform duration-150 active:scale-[0.98] hover:bg-white/90 whitespace-nowrap"
              >
                View film
              </Link>
              <button
                type="button"
                onClick={() => toggleWatchlist(active.id)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/15 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/25 whitespace-nowrap"
              >
                {inWatchlist ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>In Watchlist</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    <span>+ Watchlist</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function EmptyCatalogHero({ supabaseReady }: { supabaseReady: boolean }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="relative overflow-hidden rounded-3xl bg-zinc-950 shadow-[var(--shadow-elevated)]">
        <div className="relative h-[440px] w-full sm:h-[500px]">
          <img
            src="/src/assets/images/cinema_backdrop_hero_1796992193007.jpg"
            alt="Minimalist architectural cinema screening room"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-white/75">Reel Film Catalog</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-5xl">
                Cinema, thoughtfully curated.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                {supabaseReady
                  ? 'Your Supabase catalog is connected and ready. Open the Admin importer to bring in films, cast biographies, and streaming availability from TMDB.'
                  : 'Connect your Supabase project and import films from TMDB in the Admin console to populate your discovery rails.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={supabaseReady ? '/admin/import' : '/admin/settings'}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white/90 whitespace-nowrap"
                >
                  <Settings className="h-4 w-4" />
                  <span>{supabaseReady ? 'Import Movies from TMDB' : 'Connect Supabase & TMDB'}</span>
                </Link>
                <Link
                  to="/watchlist"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/25 bg-white/15 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25 whitespace-nowrap"
                >
                  View Watchlist
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
