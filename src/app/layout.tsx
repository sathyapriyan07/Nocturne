import { Outlet } from 'react-router-dom';
import { DockNav } from '@/src/components/DockNav';
import { Footer } from '@/src/components/Footer';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] pb-28 text-[var(--text-primary)]">
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id="liquid-refract" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.02"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="soft"
            scale="26"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <DockNav />
    </div>
  );
}
