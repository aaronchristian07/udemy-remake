export function LivestreamSkeletonCard() {
  return (
    <div className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 overflow-hidden animate-pulse">
      <div className="w-full aspect-video bg-zinc-800" />
      <div className="py-3 px-3 flex flex-col gap-2">
        <div className="h-3 bg-zinc-700 rounded w-full" />
        <div className="h-3 bg-zinc-700 rounded w-3/4" />
        <div className="flex items-center gap-2 mt-1">
          <div className="w-5 h-5 rounded-full bg-zinc-700 flex-shrink-0" />
          <div className="h-2.5 bg-zinc-700 rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}
