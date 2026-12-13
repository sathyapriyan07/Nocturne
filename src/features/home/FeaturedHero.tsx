import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { useAmbientColor } from '@/src/hooks/useAmbientColor';
import { HeroSlide } from './HeroSlide';
import { PageDots } from './PageDots';
import type { FeaturedMovie } from './api';

interface FeaturedHeroProps {
  movies: FeaturedMovie[];
}

const AUTOPLAY_MS = 7000;

export function FeaturedHero({ movies }: FeaturedHeroProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const imageRefs = useRef<Array<HTMLImageElement | null>>([]);
  const remainingMs = useRef(AUTOPLAY_MS);
  const timerStartedAt = useRef(0);
  const timerCompleted = useRef(false);
  const animationFrame = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const activeMovie = movies[activeIndex];
  const ambientColor = useAmbientColor(activeMovie?.id ?? 0, activeMovie?.poster_path ?? null);
  const playing =
    movies.length > 1 &&
    !userPaused &&
    !hovered &&
    !focused &&
    !interacting &&
    inViewport &&
    tabVisible &&
    !reducedMotion;

  const goToSlide = useCallback(
    (index: number, behavior?: ScrollBehavior) => {
      const track = trackRef.current;
      if (!track || movies.length === 0) return;
      const target = Math.max(0, Math.min(movies.length - 1, index));
      track.scrollTo({
        left: target * track.clientWidth,
        behavior: behavior || (reducedMotion ? 'auto' : 'smooth'),
      });
    },
    [movies.length, reducedMotion]
  );

  const setSlide = useCallback((index: number) => {
    setActiveIndex((previous) => {
      if (previous === index) return previous;
      remainingMs.current = AUTOPLAY_MS;
      timerCompleted.current = true;
      return index;
    });
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setTabVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInViewport(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.6) continue;
          const index = Number((entry.target as HTMLElement).dataset.slideIndex);
          if (Number.isInteger(index)) setSlide(index);
        }
      },
      { root: track, threshold: 0.6 }
    );
    Array.from(track.children).forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [movies.length, setSlide]);

  const updateParallax = useCallback(() => {
    if (reducedMotion) return;
    cancelAnimationFrame(animationFrame.current);
    animationFrame.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;
      const width = track.clientWidth || 1;
      imageRefs.current.forEach((image, index) => {
        if (!image) return;
        const horizontalOffset = track.scrollLeft - index * width;
        const x = -horizontalOffset * 0.3;
        const y = window.scrollY * 0.12;
        image.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.08)`;
      });
    });
  }, [reducedMotion]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (reducedMotion) {
      imageRefs.current.forEach((image) => {
        if (image) image.style.transform = '';
      });
      return;
    }

    updateParallax();
    track.addEventListener('scroll', updateParallax, { passive: true });
    window.addEventListener('scroll', updateParallax, { passive: true });
    window.addEventListener('resize', updateParallax, { passive: true });
    return () => {
      cancelAnimationFrame(animationFrame.current);
      track.removeEventListener('scroll', updateParallax);
      window.removeEventListener('scroll', updateParallax);
      window.removeEventListener('resize', updateParallax);
    };
  }, [reducedMotion, updateParallax, movies.length]);

  useEffect(() => {
    if (!playing) return;
    const duration = remainingMs.current;
    timerStartedAt.current = performance.now();
    timerCompleted.current = false;
    const timeout = window.setTimeout(() => {
      timerCompleted.current = true;
      remainingMs.current = AUTOPLAY_MS;
      goToSlide((activeIndex + 1) % movies.length);
    }, duration);

    return () => {
      window.clearTimeout(timeout);
      if (!timerCompleted.current) {
        remainingMs.current = Math.max(0, duration - (performance.now() - timerStartedAt.current));
      }
      timerCompleted.current = false;
    };
  }, [activeIndex, goToSlide, movies.length, playing]);

  const manualSelect = (index: number) => {
    setUserPaused(true);
    goToSlide(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.target as HTMLElement;
    if (target.closest('input, select, textarea, [contenteditable="true"]')) return;
    event.preventDefault();
    setUserPaused(true);
    goToSlide((activeIndex + (event.key === 'ArrowRight' ? 1 : -1) + movies.length) % movies.length);
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || event.button === 0) setInteracting(true);
  };

  const onPointerUp = () => setInteracting(false);
  const onFocusOut = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  const imageRef = useCallback(
    (index: number) => (image: HTMLImageElement | null) => {
      imageRefs.current[index] = image;
    },
    []
  );

  if (movies.length === 0) return <h1 className="sr-only">Discover</h1>;

  return (
    <section
      ref={sectionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured films"
      tabIndex={0}
      className="group/hero relative h-[68vh] min-h-[420px] max-h-[640px] w-full outline-none md:h-[78vh] md:max-h-none"
      onKeyDown={onKeyDown}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={onFocusOut}
    >
      <h1 className="sr-only">Discover</h1>
      <div
        ref={trackRef}
        className="home-hero-track flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        aria-live={playing ? 'off' : 'polite'}
      >
        {movies.map((movie, index) => (
          <div key={movie.id} data-slide-index={index} className="h-full w-full shrink-0 snap-center snap-always">
            <HeroSlide
              movie={movie}
              index={index}
              total={movies.length}
              first={index === 0}
              active={index === activeIndex}
              ambientColor={index === activeIndex ? ambientColor : 'var(--accent)'}
              inWatchlist={isInWatchlist(movie.id)}
              onToggleWatchlist={toggleWatchlist}
              imageRef={imageRef(index)}
            />
          </div>
        ))}
      </div>

      {movies.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous featured film"
            onClick={() => manualSelect((activeIndex - 1 + movies.length) % movies.length)}
            className="liquid-glass absolute left-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[var(--lg-ink)] opacity-0 transition-opacity group-hover/hero:opacity-100 focus-visible:opacity-100 md:flex"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Next featured film"
            onClick={() => manualSelect((activeIndex + 1) % movies.length)}
            className="liquid-glass absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[var(--lg-ink)] opacity-0 transition-opacity group-hover/hero:opacity-100 focus-visible:opacity-100 md:flex"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center px-2 sm:bottom-5">
            <PageDots
              count={movies.length}
              activeIndex={activeIndex}
              playing={playing}
              reducedMotion={reducedMotion}
              onSelect={manualSelect}
              onTogglePlayback={() => setUserPaused((paused) => !paused)}
            />
          </div>
        </>
      )}
    </section>
  );
}
