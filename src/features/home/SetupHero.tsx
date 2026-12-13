import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface SetupHeroProps {
  supabaseReady: boolean;
}

export function SetupHero({ supabaseReady }: SetupHeroProps) {
  return (
    <section className="relative flex min-h-[68vh] max-h-[720px] w-full items-end overflow-hidden bg-zinc-950 md:min-h-[78vh]">
      <img
        src="/src/assets/images/cinema_backdrop_hero_1796992193007.jpg"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,.2),rgba(0,0,0,.15)_35%,rgba(0,0,0,.9)_100%)]" />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 pb-20 pt-[max(env(safe-area-inset-top),24px)] sm:px-6 md:pb-24">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(2.5rem,9vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.03em] text-white [text-wrap:balance]">
            Cinema, thoughtfully curated.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/85 sm:text-base sm:leading-7">
            {supabaseReady
              ? 'Your catalog is ready for its first films. Import movies, cast, and streaming availability to start exploring.'
              : 'Connect your catalog and bring in films, cast, and streaming availability to start exploring.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/admin/import"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-black transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              Import Movies from TMDB
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/admin/settings"
              className="inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              Setup guide
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
