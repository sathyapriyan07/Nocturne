import { Helmet } from 'react-helmet-async';

interface SeoProps {
  title: string;
  description?: string;
  image?: string | null;
  preloadImage?: string | null;
  preloadImageSrcSet?: string;
  type?: 'website' | 'video.movie' | 'profile';
}

export function Seo({
  title,
  description = 'Discover curated films, cast filmographies, trailers, and where to watch across streaming services with Reel.',
  image,
  preloadImage,
  preloadImageSrcSet,
  type = 'website',
}: SeoProps) {
  const fullTitle = title.includes('Reel') ? title : `${title} – Reel`;
  const canonical =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Reel" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {canonical && <link rel="canonical" href={canonical} />}
      {preloadImage && (
        <link
          rel="preload"
          as="image"
          href={preloadImage}
          fetchPriority="high"
          imageSrcSet={preloadImageSrcSet}
          imageSizes="100vw"
        />
      )}
      {canonical && <meta property="og:url" content={canonical} />}
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}
    </Helmet>
  );
}
