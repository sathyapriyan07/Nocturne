export function HomeLoadingState() {
  return (
    <div aria-label="Loading Discover" aria-busy="true">
      <div className="h-[68vh] min-h-[420px] max-h-[640px] w-full bg-[var(--bg-elevated)] md:h-[78vh] md:max-h-none" />
      <div className="mx-auto -mt-6 max-w-[1200px] px-4 pt-3 sm:px-6 lg:px-8">
        <div className="mb-4 h-6 w-48 rounded bg-[var(--bg-elevated)]" />
        <div className="flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-[158px] w-[280px] shrink-0 rounded-xl bg-[var(--bg-elevated)] md:h-[192px] md:w-[340px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
