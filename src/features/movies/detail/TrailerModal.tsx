import { useEffect } from 'react';
import { X } from 'lucide-react';
import { toYouTubeEmbedUrl } from '@/src/lib/youtube';
import type { MovieVideoRow } from '@/src/types/database';

interface TrailerModalProps {
  video: MovieVideoRow;
  movieTitle: string;
  onClose: () => void;
}

export default function TrailerModal({ video, movieTitle, onClose }: TrailerModalProps) {
  const embedUrl = toYouTubeEmbedUrl(video.key, { autoplay: true });

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-3 sm:p-8"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={`${movieTitle} trailer`} className="relative w-full max-w-5xl">
        <button
          type="button"
          aria-label="Close trailer"
          onClick={onClose}
          className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <X className="h-6 w-6" />
        </button>
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          {embedUrl ? (
            <iframe
              title={video.name || `${movieTitle} trailer`}
              src={embedUrl}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-5 text-sm text-white">
              This trailer is unavailable.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
