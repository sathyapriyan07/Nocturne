import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AdminAuthProvider } from '@/src/features/admin/AdminAuthContext';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 3,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AdminAuthProvider>
          <ErrorBoundary>{children}</ErrorBoundary>
        </AdminAuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
