import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, Save, Trash2, Tv, Video, X } from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import { importMovieById, refreshWatchProvidersOnly } from '@/src/lib/tmdb';
import { moviePath } from '@/src/lib/slug';
import { customTrailerRowId, extractYouTubeId, toYouTubeWatchUrl } from '@/src/lib/youtube';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieRow, MovieVideoRow } from '@/src/types/database';

export function AdminMovieEditPage() {
  const { id } = useParams();
  const movieId = Number.parseInt(id || '', 10);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: editData, isLoading, refetch } = useQuery({
    queryKey: ['admin-movie-edit', movieId],
    enabled: Number.isFinite(movieId) && movieId > 0,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return null;
      const [{ data: movieData, error: movieErr }, { data: videoRows }] = await Promise.all([
        supabase.from('movies').select('*').eq('id', movieId).maybeSingle(),
        supabase
          .from('movie_videos')
          .select('*')
          .eq('movie_id', movieId)
          .order('official', { ascending: false }),
      ]);
      if (movieErr) throw movieErr;
      if (!movieData) return null;
      const videos = (videoRows || []) as MovieVideoRow[];
      const customTrailer = videos.find((v) => v.id === customTrailerRowId(movieId)) || null;
      const tmdbTrailer =
        videos.find((v) => !v.id.startsWith('custom-trailer-') && v.site?.toLowerCase() === 'youtube') || null;
      return {
        movie: movieData as MovieRow,
        customTrailer,
        tmdbTrailer,
      };
    },
  });

  const movie = editData?.movie || null;
  const tmdbFallbackTrailer = editData?.tmdbTrailer || null;

  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [overview, setOverview] = useState('');
  const [posterPath, setPosterPath] = useState('');
  const [backdropPath, setBackdropPath] = useState('');
  const [logoPath, setLogoPath] = useState('');
  const [trailerUrl, setTrailerUrl] = useState('');
  const [certification, setCertification] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [runtime, setRuntime] = useState('');
  const [imdbRating, setImdbRating] = useState('');
  const [rottenTomatoesRating, setRottenTomatoesRating] = useState('');
  const [letterboxdRating, setLetterboxdRating] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editData?.movie) return;
    const m = editData.movie;
    setTitle(m.title || '');
    setTagline(m.tagline || '');
    setOverview(m.overview || '');
    setPosterPath(m.poster_path || '');
    setBackdropPath(m.backdrop_path || '');
    setLogoPath(m.logo_path || '');
    setTrailerUrl(
      editData.customTrailer?.key ? toYouTubeWatchUrl(editData.customTrailer.key) || editData.customTrailer.key : ''
    );
    setCertification(m.certification || '');
    setReleaseDate(m.release_date || '');
    setRuntime(m.runtime ? String(m.runtime) : '');
    setImdbRating(m.imdb_rating != null ? String(m.imdb_rating) : '');
    setRottenTomatoesRating(m.rotten_tomatoes_rating != null ? String(m.rotten_tomatoes_rating) : '');
    setLetterboxdRating(m.letterboxd_rating != null ? String(m.letterboxd_rating) : '');
    setIsFeatured(Boolean(m.is_featured));
    setIsHidden(Boolean(m.is_hidden));
  }, [editData]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !movie) return;

    const trimmedTrailer = trailerUrl.trim();
    const parsedYtId = trimmedTrailer ? extractYouTubeId(trimmedTrailer) : null;
    if (trimmedTrailer && !parsedYtId) {
      setErrorMsg('Please enter a valid YouTube trailer URL (youtube.com or youtu.be) or 11-character video ID.');
      return;
    }

    const ratings = [
      { value: imdbRating, label: 'IMDb', max: 10 },
      { value: rottenTomatoesRating, label: 'Rotten Tomatoes', max: 100 },
      { value: letterboxdRating, label: 'Letterboxd', max: 5 },
    ];
    for (const rating of ratings) {
      if (rating.value.trim() === '') continue;
      const value = Number(rating.value);
      if (!Number.isFinite(value) || value < 0 || value > rating.max) {
        setErrorMsg(`${rating.label} rating must be between 0 and ${rating.max}.`);
        return;
      }
    }

    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('movies')
        .update({
          title: title.trim(),
          tagline: tagline.trim() || null,
          overview: overview.trim() || null,
          poster_path: posterPath.trim() || null,
          backdrop_path: backdropPath.trim() || null,
          logo_path: logoPath.trim() || null,
          certification: certification.trim() || null,
          release_date: releaseDate.trim() || null,
          runtime: runtime ? Number.parseInt(runtime, 10) : null,
          imdb_rating: imdbRating.trim() === '' ? null : Number(imdbRating),
          rotten_tomatoes_rating:
            rottenTomatoesRating.trim() === '' ? null : Number(rottenTomatoesRating),
          letterboxd_rating: letterboxdRating.trim() === '' ? null : Number(letterboxdRating),
          is_featured: isFeatured,
          is_hidden: isHidden,
          updated_at: nowIso,
        })
        .eq('id', movie.id);
      if (error) throw error;

      const customId = customTrailerRowId(movie.id);
      if (parsedYtId) {
        const { error: vidErr } = await supabase.from('movie_videos').upsert(
          {
            id: customId,
            movie_id: movie.id,
            key: parsedYtId,
            site: 'YouTube',
            type: 'Trailer',
            name: 'Official Trailer',
            official: true,
            published_at: nowIso,
          },
          { onConflict: 'id' }
        );
        if (vidErr) throw vidErr;
      } else {
        const { error: delVidErr } = await supabase.from('movie_videos').delete().eq('id', customId);
        if (delVidErr) throw delVidErr;
      }

      setStatusMsg('Changes saved.');
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['movie', movie.id] });
      queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshFull = async () => {
    if (!movie) return;
    setRefreshing(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await importMovieById(movie.id);
      setStatusMsg('Movie refreshed from TMDB.');
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['movie', movie.id] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Refresh failed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefreshWatch = async () => {
    if (!movie) return;
    setRefreshing(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await refreshWatchProvidersOnly(movie.id);
      setStatusMsg('Where-to-Watch providers refreshed.');
      queryClient.invalidateQueries({ queryKey: ['movie', movie.id] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Watch provider refresh failed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !movie) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('movies').delete().eq('id', movie.id);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      navigate('/admin/movies', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
      setSaving(false);
    }
  };

  if (isLoading) {
    return <div className="py-12 text-sm text-[var(--text-secondary)]">Loading movie…</div>;
  }

  if (!movie) {
    return (
      <div className="py-12">
        <p className="text-sm text-[var(--text-secondary)]">Movie not found.</p>
        <Link to="/admin/movies" className="mt-4 inline-block text-sm font-medium text-[var(--accent)]">
          Back to movies
        </Link>
      </div>
    );
  }

  return (
    <>
      <Seo title={`Edit: ${movie.title}`} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/admin/movies"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Movies</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={moviePath(movie.id, movie.slug || movie.title)}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              View Public Page
            </Link>
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefreshWatch}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            >
              <Tv className="h-3.5 w-3.5" />
              <span>Refresh Where-to-Watch</span>
            </button>
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefreshFull}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Re-import from TMDB</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Release Date</label>
              <input
                type="date"
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">Runtime (min)</label>
                <input
                  type="number"
                  value={runtime}
                  onChange={(e) => setRuntime(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">Certification</label>
                <input
                  type="text"
                  value={certification}
                  onChange={(e) => setCertification(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">External Ratings</p>
              <div className="mt-1.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="imdb-rating" className="block text-[11px] text-[var(--text-tertiary)]">
                    IMDb (out of 10)
                  </label>
                  <input
                    id="imdb-rating"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={imdbRating}
                    onChange={(e) => setImdbRating(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="rotten-tomatoes-rating" className="block text-[11px] text-[var(--text-tertiary)]">
                    Rotten Tomatoes (%)
                  </label>
                  <input
                    id="rotten-tomatoes-rating"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={rottenTomatoesRating}
                    onChange={(e) => setRottenTomatoesRating(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="letterboxd-rating" className="block text-[11px] text-[var(--text-tertiary)]">
                    Letterboxd (out of 5)
                  </label>
                  <input
                    id="letterboxd-rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={letterboxdRating}
                    onChange={(e) => setLetterboxdRating(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Poster Path</label>
              <input
                type="text"
                value={posterPath}
                onChange={(e) => setPosterPath(e.target.value)}
                placeholder="/abc123.jpg"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Backdrop Path</label>
              <input
                type="text"
                value={backdropPath}
                onChange={(e) => setBackdropPath(e.target.value)}
                placeholder="/xyz789.jpg"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Title Logo Path</label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={logoPath}
                  onChange={(e) => setLogoPath(e.target.value)}
                  placeholder="/logo123.png"
                  className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
                />
                {logoPath.trim() && (
                  <div className="flex h-12 items-center justify-center rounded-xl bg-zinc-900 px-4">
                    <img
                      src={`https://image.tmdb.org/t/p/w300${logoPath.trim()}`}
                      alt={`${title} logo preview`}
                      referrerPolicy="no-referrer"
                      className="max-h-8 w-auto object-contain"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="custom-trailer-url" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Hero Trailer Link (YouTube URL or Video ID)
                </label>
                {tmdbFallbackTrailer && !trailerUrl.trim() && (
                  <span className="text-[11px] text-[var(--text-tertiary)]">
                    TMDB trailer active ({tmdbFallbackTrailer.key})
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Video className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
                  <input
                    id="custom-trailer-url"
                    type="text"
                    value={trailerUrl}
                    onChange={(e) => setTrailerUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-10 pr-10 text-sm text-[var(--text-primary)]"
                  />
                  {trailerUrl && (
                    <button
                      type="button"
                      onClick={() => setTrailerUrl('')}
                      aria-label="Clear custom trailer link"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {(() => {
                  const previewId = extractYouTubeId(trailerUrl);
                  if (!trailerUrl.trim()) return null;
                  if (!previewId) {
                    return (
                      <span className="text-xs font-medium text-red-500">
                        Invalid YouTube URL
                      </span>
                    );
                  }
                  return (
                    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1.5 pr-3">
                      <img
                        src={`https://i.ytimg.com/vi/${encodeURIComponent(previewId)}/mqdefault.jpg`}
                        alt="YouTube trailer thumbnail preview"
                        referrerPolicy="no-referrer"
                        className="h-10 w-18 rounded-lg object-cover"
                      />
                      <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                        {previewId}
                      </span>
                    </div>
                  );
                })()}
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--text-tertiary)]">
                Plays directly in the movie detail page hero via YouTube embed. Leave blank to fall back to the imported TMDB trailer.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">Overview</label>
            <textarea
              rows={4}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Featured in Homepage Carousel</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={isHidden}
                onChange={(e) => setIsHidden(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Hidden from Public Catalog</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5">
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-500/30 px-4 text-sm font-medium text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Movie</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
