import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Folder from '@/src/components/Folder/Folder';
import { tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { useTheme } from '@/src/hooks/useTheme';
import type { KnownForMovie } from './api';

interface KnownForFolderProps {
  movies: KnownForMovie[];
}

export default function KnownForFolder({ movies }: KnownForFolderProps) {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const isSmallScreen = useMediaQuery('(max-width: 399px)');
  const isMdUp = useMediaQuery('(min-width: 768px)');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isTouchDevice = useMediaQuery('(pointer: coarse)');
  const [hasOpened, setHasOpened] = useState(false);

  const size = isSmallScreen ? 0.7 : isMdUp ? 1 : 0.85;
  const layout = !isMdUp || movies.length <= 2 ? 'row' : 'spread';
  const folderHeight = Math.round(196 * size);

  const folderItems = useMemo(
    () =>
      movies
        .slice(0, 6)
        .map((m) => {
          const image = tmdbImageUrl(m.poster_path, 'w342');
          if (!image) return null;
          return {
            image,
            title: m.title,
            alt: `${m.title} poster`,
            id: m.id,
            slug: m.slug,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [movies]
  );

  if (folderItems.length === 0) return null;

  return (
    <div className="flex flex-col items-center">
      <div
        className="flex w-full items-center justify-center pt-14 pb-6"
        style={{ minHeight: `${folderHeight + 80}px` }}
      >
        <Folder
          mode="flap"
          variant="solid"
          color="#0071e3"
          paperColor="#ffffff"
          label="Known For"
          tabPosition="right"
          layout={layout}
          size={size}
          theme={isDark ? 'dark' : 'light'}
          zoomOnClick={false}
          draggable
          peek={!prefersReducedMotion}
          intro={!prefersReducedMotion}
          items={folderItems}
          onOpenChange={(open) => {
            if (open) setHasOpened(true);
          }}
          onItemClick={(item) => {
            if (item.id != null) {
              navigate(moviePath(item.id, item.slug || item.title));
            }
          }}
        />
      </div>

      {!hasOpened && (
        <p className="mt-1 text-center text-xs font-medium text-[var(--text-tertiary)]">
          {isTouchDevice ? 'Tap to open' : 'Click to open, drag posters out'}
        </p>
      )}
    </div>
  );
}
