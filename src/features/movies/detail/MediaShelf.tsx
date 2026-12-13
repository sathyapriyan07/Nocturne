import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import { tmdbImageUrl } from '@/src/lib/image';
import type { MovieImageRow, MovieVideoRow } from '@/src/types/database';

interface MediaShelfProps {
  movieTitle: string;
  videos: MovieVideoRow[];
  images: MovieImageRow[];
  onPlayTrailer: (video: MovieVideoRow) => void;
}

export function MediaShelf({ movieTitle, videos, images, onPlayTrailer }: MediaShelfProps) {
  const [lightboxPath, setLightboxPath] = useState<string | null>(null);
  const photos = images.filter((image) => image.kind === 'backdrop').slice(0, 8);

  useEffect(() => {
    if (!lightboxPath) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxPath(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [lightboxPath]);

  if (videos.length === 0 && photos.length === 0) return null;

  return (
    <section className="mt-7" aria-label="Trailers and photos">
      {videos.length > 0 && (
        <div>
          <h2 className="mb-3 text-base font-semibold text-[var(--ink)] sm:text-lg">Trailers &amp; Clips</h2>
          <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
            <ul className="flex w-max gap-3">
              {videos.slice(0, 6).map((video) => (
                <li key={video.id} className="w-56 shrink-0 sm:w-72">
                  <button
                    type="button"
                    onClick={() => onPlayTrailer(video)}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="flex aspect-video items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--ink)]">
                      <Play className="h-8 w-8 fill-current transition-transform group-hover:scale-110" />
                    </span>
                    <span className="mt-2 block truncate text-sm font-medium text-[var(--ink)]">{video.name || `${movieTitle} trailer`}</span>
                    <span className="mt-0.5 block text-xs text-[var(--ink-dim)]">{video.type}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <div className={videos.length > 0 ? 'mt-6' : ''}>
          <h2 className="mb-3 text-base font-semibold text-[var(--ink)] sm:text-lg">Photos</h2>
          <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
            <ul className="flex w-max gap-3">
              {photos.map((photo) => {
                const photoUrl = tmdbImageUrl(photo.file_path, 'w780');
                return photoUrl ? (
                  <li key={photo.id} className="w-56 shrink-0 sm:w-72">
                    <button
                      type="button"
                      aria-label={`View ${movieTitle} photo`}
                      onClick={() => setLightboxPath(photo.file_path)}
                      className="block w-full overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <img src={photoUrl} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
                    </button>
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        </div>
      )}

      {lightboxPath && (
        <div
          role="presentation"
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/90 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLightboxPath(null);
          }}
        >
          <button
            type="button"
            aria-label="Close photo"
            onClick={() => setLightboxPath(null)}
            className="absolute right-4 top-[max(env(safe-area-inset-top),16px)] flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={tmdbImageUrl(lightboxPath, 'original') || undefined}
            alt={`${movieTitle} still`}
            className="max-h-[85dvh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </section>
  );
}
