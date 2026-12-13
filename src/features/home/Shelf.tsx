import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type PointerEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ShelfProps<T extends { id: number }> {
  title: string;
  href: string;
  queryKey: readonly unknown[];
  queryFn: () => Promise<T[]>;
  renderItem: (item: T, index: number) => ReactNode;
  cardWidth: number;
  shape: 'poster' | 'landscape';
  subtitle?: string;
  overlap?: boolean;
  skeletonImageWidth?: number;
  skeletonImageOffset?: number;
}

export function Shelf<T extends { id: number }>({
  title,
  href,
  queryKey,
  queryFn,
  renderItem,
  cardWidth,
  shape,
  subtitle,
  overlap = false,
  skeletonImageWidth,
  skeletonImageOffset = 0,
}: ShelfProps<T>) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; x: number; scrollLeft: number } | null>(null);
  const draggedRef = useRef(false);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (!('IntersectionObserver' in window)) {
      setNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNearViewport(true);
        observer.disconnect();
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const { data: items, error } = useQuery({
    queryKey,
    queryFn,
    enabled: nearViewport,
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (error) console.warn(`Unable to load the "${title}" shelf.`, error);
  }, [error, title]);

  if (error || (items && items.length === 0)) return null;

  const scroll = (direction: -1 | 1) => {
    const element = scrollerRef.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: 'smooth' });
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const element = event.currentTarget;
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      scrollLeft: element.scrollLeft,
    };
    draggedRef.current = false;
    element.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (Math.abs(distance) > 5) {
      draggedRef.current = true;
      event.currentTarget.style.cursor = 'grabbing';
      event.currentTarget.style.userSelect = 'none';
      event.currentTarget.scrollLeft = drag.scrollLeft - distance;
    }
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    event.currentTarget.style.cursor = '';
    event.currentTarget.style.userSelect = '';
    window.setTimeout(() => {
      draggedRef.current = false;
    }, 0);
  };

  const suppressDraggedClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!draggedRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    draggedRef.current = false;
  };

  return (
    <section
      ref={sectionRef}
      className={`home-shelf mx-auto w-full max-w-[1200px] py-4 sm:py-5 ${overlap ? '-mt-6 pt-0' : ''}`}
    >
      <Link
        to={href}
        className="group/header mb-3 flex items-center justify-between gap-3 px-4 sm:mb-4 sm:px-6 lg:px-8"
      >
        <span className="min-w-0">
          <span className="block truncate font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink)] sm:text-[22px]">
            {title}
          </span>
          {subtitle && <span className="mt-0.5 block text-xs text-[var(--ink-dim)]">{subtitle}</span>}
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink-dim)] transition-transform group-hover/header:translate-x-0.5 group-hover/header:text-[var(--ink)]" />
      </Link>

      <div className="group/shelf relative">
        <div
          ref={scrollerRef}
          className="home-shelf-scroll flex gap-3 overflow-x-auto overscroll-x-contain px-4 sm:gap-4 sm:px-6 lg:px-8"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={suppressDraggedClick}
        >
          {items
            ? items.map((item, index) => (
                <div key={item.id} className="shrink-0 snap-start">
                  {renderItem(item, index)}
                </div>
              ))
            : Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="shrink-0" style={{ width: cardWidth }}>
                  <div
                    className="rounded-xl bg-[var(--bg-elevated)]"
                    style={{
                      width: skeletonImageWidth || '100%',
                      marginLeft: skeletonImageOffset,
                      aspectRatio: shape === 'poster' ? '2 / 3' : '16 / 9',
                    }}
                  />
                  <div
                    className="mt-2 h-4 rounded bg-[var(--bg-elevated)]"
                    style={{ width: skeletonImageWidth || '78%', marginLeft: skeletonImageOffset }}
                  />
                  <div
                    className="mt-1 h-3 w-1/2 rounded bg-[var(--bg-elevated)]"
                    style={{ marginLeft: skeletonImageOffset }}
                  />
                </div>
              ))}
        </div>

        {items && items.length > 1 && (
          <>
            <button
              type="button"
              aria-label={`Scroll ${title} left`}
              onClick={() => scroll(-1)}
              className="liquid-glass absolute left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--lg-ink)] opacity-0 transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 md:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={`Scroll ${title} right`}
              onClick={() => scroll(1)}
              className="liquid-glass absolute right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--lg-ink)] opacity-0 transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 md:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
