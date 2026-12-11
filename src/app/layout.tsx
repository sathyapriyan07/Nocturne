import { Outlet } from 'react-router-dom';
import { BottomNav } from '@/src/components/BottomNav';
import { Footer } from '@/src/components/Footer';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
