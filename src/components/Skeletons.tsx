export function HeroSkeleton() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-6">
      <div className="h-[420px] w-full rounded-3xl bg-[var(--bg-elevated)] sm:h-[500px]" />
    </div>
  );
}

export function RailSkeleton({ title }: { title?: string }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      {title ? (
        <div className="mb-4 h-6 w-48 rounded-lg bg-[var(--bg-elevated)]" />
      ) : (
        <div className="mb-4 h-6 w-40 rounded-lg bg-[var(--bg-elevated)]" />
      )}
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="w-[144px] shrink-0 sm:w-[176px]">
            <div className="aspect-[2/3] w-full rounded-2xl bg-[var(--bg-elevated)]" />
            <div className="mt-2.5 h-4 w-4/5 rounded bg-[var(--bg-elevated)]" />
            <div className="mt-1.5 h-3 w-1/2 rounded bg-[var(--bg-elevated)]" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx}>
          <div className="aspect-[2/3] w-full rounded-2xl bg-[var(--bg-elevated)]" />
          <div className="mt-2.5 h-4 w-4/5 rounded bg-[var(--bg-elevated)]" />
          <div className="mt-1.5 h-3 w-1/2 rounded bg-[var(--bg-elevated)]" />
        </div>
      ))}
    </div>
  );
}

export function MovieDetailSkeleton() {
  return (
    <div className="pb-32">
      <div className="h-[62vh] min-h-[360px] max-h-[560px] w-full bg-[var(--bg-elevated)] md:h-[70vh] md:min-h-[500px] md:max-h-[760px]" />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="-mt-24 flex flex-col items-center md:-mt-32 md:flex-row md:items-end md:gap-7">
          <div className="order-2 mt-5 aspect-[2/3] w-24 shrink-0 rounded-xl bg-[var(--bg-subtle)] sm:w-28 md:order-1 md:mt-0 md:w-36 md:rounded-2xl" />
          <div className="order-1 flex w-full flex-1 flex-col items-center space-y-3 pb-1 md:order-2 md:items-start">
            <div className="h-10 w-2/3 max-w-[420px] rounded-xl bg-[var(--bg-elevated)] sm:h-16" />
            <div className="h-4 w-1/2 max-w-[320px] rounded bg-[var(--bg-elevated)]" />
            <div className="flex gap-2">
              <div className="h-6 w-14 rounded-full bg-[var(--bg-elevated)]" />
              <div className="h-6 w-16 rounded-full bg-[var(--bg-elevated)]" />
              <div className="h-6 w-16 rounded-full bg-[var(--bg-elevated)]" />
            </div>
          </div>
        </div>
        <div className="mx-auto mt-7 grid max-w-[560px] grid-cols-[minmax(0,1fr)_repeat(3,52px)] gap-2">
          <div className="h-[52px] rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-[52px] rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-[52px] rounded-full bg-[var(--bg-elevated)]" />
          <div className="h-[52px] rounded-full bg-[var(--bg-elevated)]" />
        </div>
        <div className="mt-7 space-y-4">
          <div className="h-4 w-full rounded bg-[var(--bg-elevated)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--bg-elevated)]" />
          <div className="h-4 w-3/4 rounded bg-[var(--bg-elevated)]" />
        </div>
        <div className="mt-8 h-12 rounded-full bg-[var(--bg-elevated)]" />
        <div className="mt-6 h-24 rounded-2xl bg-[var(--bg-elevated)]" />
      </div>
    </div>
  );
}

export function PersonDetailSkeleton() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-8 md:flex-row">
        <div className="aspect-[3/4] w-44 shrink-0 rounded-3xl bg-[var(--bg-elevated)] sm:w-56" />
        <div className="flex-1 space-y-4">
          <div className="h-10 w-64 rounded-xl bg-[var(--bg-elevated)]" />
          <div className="h-4 w-48 rounded bg-[var(--bg-elevated)]" />
          <div className="mt-6 h-4 w-full rounded bg-[var(--bg-elevated)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--bg-elevated)]" />
          <div className="h-4 w-4/6 rounded bg-[var(--bg-elevated)]" />
        </div>
      </div>
    </div>
  );
}
