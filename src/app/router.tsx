import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layout';
import { HomePage } from '@/src/features/movies/HomePage';
import { MovieDetailPage } from '@/src/features/movies/MovieDetailPage';
import { PersonPage } from '@/src/features/people/PersonPage';
import { SearchPage } from '@/src/features/search/SearchPage';
import { WatchlistPage } from '@/src/features/watchlist/WatchlistPage';
import { NotFoundPage } from '@/src/features/movies/NotFoundPage';
import { AdminGuard } from '@/src/features/admin/AdminAuthContext';

const AdminLoginPage = lazy(() =>
  import('@/src/features/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('@/src/features/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('@/src/features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminImportPage = lazy(() =>
  import('@/src/features/admin/AdminImportPage').then((m) => ({ default: m.AdminImportPage }))
);
const AdminMoviesPage = lazy(() =>
  import('@/src/features/admin/AdminMoviesPage').then((m) => ({ default: m.AdminMoviesPage }))
);
const AdminMovieEditPage = lazy(() =>
  import('@/src/features/admin/AdminMovieEditPage').then((m) => ({ default: m.AdminMovieEditPage }))
);
const AdminPeoplePage = lazy(() =>
  import('@/src/features/admin/AdminPeoplePage').then((m) => ({ default: m.AdminPeoplePage }))
);
const AdminGenresPage = lazy(() =>
  import('@/src/features/admin/AdminGenresPage').then((m) => ({ default: m.AdminGenresPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/src/features/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
      <div className="h-8 w-44 animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
      <div className="mt-6 h-56 w-full animate-pulse rounded-3xl bg-[var(--bg-elevated)]" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/movie/:id" element={<MovieDetailPage />} />
            <Route path="/person/:id" element={<PersonPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <AdminGuard>
                  <AdminLayout />
                </AdminGuard>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="import" element={<AdminImportPage />} />
              <Route path="movies" element={<AdminMoviesPage />} />
              <Route path="movies/:id" element={<AdminMovieEditPage />} />
              <Route path="people" element={<AdminPeoplePage />} />
              <Route path="genres" element={<AdminGenresPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
