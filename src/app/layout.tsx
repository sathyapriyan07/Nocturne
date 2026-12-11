import { Outlet } from 'react-router-dom';
import { TopNav } from '@/src/components/TopNav';
import { TabBar } from '@/src/components/TabBar';
import { Footer } from '@/src/components/Footer';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <TabBar />
    </div>
  );
}
