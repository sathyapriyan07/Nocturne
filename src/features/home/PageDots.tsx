import { Pause, Play } from 'lucide-react';

interface PageDotsProps {
  count: number;
  activeIndex: number;
  playing: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
  onTogglePlayback: () => void;
}

export function PageDots({
  count,
  activeIndex,
  playing,
  reducedMotion,
  onSelect,
  onTogglePlayback,
}: PageDotsProps) {
  if (count < 2) return null;

  return (
    <div className="liquid-glass inline-flex min-h-12 items-center justify-center rounded-full px-1.5 py-1">
      {Array.from({ length: count }, (_, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={index}
            type="button"
            aria-label={`Go to featured film ${index + 1}`}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(index)}
            className="flex h-11 min-w-9 items-center justify-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-1"
          >
            <span className={`relative block h-1.5 overflow-hidden rounded-full transition-[width] duration-200 motion-reduce:transition-none ${active ? 'w-6 bg-[var(--lg-ink-dim)]' : 'w-1.5 bg-[var(--lg-ink-dim)]'}`}>
              {active && (
                <span
                  className="home-dot-progress absolute inset-0 origin-left rounded-full bg-[var(--lg-ink)]"
                  style={{ animationPlayState: playing ? 'running' : 'paused' }}
                />
              )}
            </span>
          </button>
        );
      })}
      <span className="mx-1 h-6 w-px bg-[var(--lg-ink-dim)]/30" aria-hidden="true" />
      <button
        type="button"
        aria-label={
          reducedMotion
            ? 'Autoplay disabled by reduced motion preference'
            : playing
              ? 'Pause featured films'
              : 'Play featured films'
        }
        aria-pressed={!playing}
        disabled={reducedMotion}
        onClick={onTogglePlayback}
        className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--lg-ink)] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-1"
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
      </button>
    </div>
  );
}
