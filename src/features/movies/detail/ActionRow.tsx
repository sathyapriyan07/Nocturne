import { useState } from 'react';
import { Check, Eye, Play, Plus, Share2 } from 'lucide-react';
import type { MovieRow } from '@/src/types/database';

interface ActionRowProps {
  movie: MovieRow;
  hasTrailer: boolean;
  inWatchlist: boolean;
  watched: boolean;
  onToggleWatchlist: () => void;
  onToggleWatched: () => void;
  onPlayTrailer: () => void;
  onWhereToWatch: () => void;
}

async function copyCurrentUrl(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(window.location.href);
    return true;
  } catch {
    const input = document.createElement('textarea');
    input.value = window.location.href;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand('copy');
    input.remove();
    return copied;
  }
}

export function ActionRow({
  movie,
  hasTrailer,
  inWatchlist,
  watched,
  onToggleWatchlist,
  onToggleWatched,
  onPlayTrailer,
  onWhereToWatch,
}: ActionRowProps) {
  const [toast, setToast] = useState('');

  const share = async () => {
    try {
      if (navigator.share) {
        try {
          await navigator.share({
            title: movie.title,
            text: movie.tagline || `Check out ${movie.title} on Reel`,
            url: window.location.href,
          });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
        }
      }

      const copied = await copyCurrentUrl();
      setToast(copied ? 'Link copied' : 'Could not copy link');
    } catch {
      setToast('Could not copy link');
    }
    window.setTimeout(() => setToast(''), 2200);
  };

  return (
    <div className="mx-auto mt-7 w-full max-w-[1200px] px-4 sm:px-6 md:mt-8">
      <div className="mx-auto grid max-w-[560px] grid-cols-[minmax(0,1fr)_repeat(3,52px)] gap-2 sm:gap-3">
        <button
          type="button"
          onClick={hasTrailer ? onPlayTrailer : onWhereToWatch}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--page-bg)] transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 sm:text-sm"
        >
          {hasTrailer ? <Play className="h-4 w-4 fill-current" /> : null}
          <span className="truncate">{hasTrailer ? 'Watch Trailer' : 'Where to Watch'}</span>
        </button>

        <button
          type="button"
          aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
          aria-pressed={inWatchlist}
          onClick={onToggleWatchlist}
          className="flex min-h-[52px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink)] shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
        >
          <span className="relative flex h-6 w-6 items-center justify-center">
            <Plus className={`absolute h-5 w-5 transition-[transform,opacity] motion-reduce:transition-none ${inWatchlist ? 'scale-50 opacity-0' : 'scale-100 opacity-100'}`} />
            <Check className={`absolute h-5 w-5 transition-[transform,opacity] motion-reduce:transition-none ${inWatchlist ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
          </span>
        </button>

        <button
          type="button"
          aria-label={watched ? 'Mark as not watched' : 'Mark as watched'}
          aria-pressed={watched}
          onClick={onToggleWatched}
          className={`flex min-h-[52px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 ${
            watched ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
          }`}
        >
          <Eye className={`h-5 w-5 ${watched ? 'fill-current' : ''}`} strokeWidth={watched ? 2.4 : 1.8} />
        </button>

        <button
          type="button"
          aria-label="Share movie"
          onClick={share}
          className="flex min-h-[52px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink)] shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
        >
          <Share2 className="h-5 w-5" strokeWidth={1.8} />
        </button>
      </div>
      <div className="sr-only" aria-live="polite" role="status">{toast}</div>
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--page-bg)] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
