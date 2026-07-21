export const SkeletonRow = () => {
    return (
        <div className="flex items-center gap-4 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-4 px-6 animate-pulse">
            <div className="h-4 w-4 rounded bg-zinc-700 flex-shrink-0" />
            <div className="h-16 w-28 rounded-md bg-zinc-700 flex-shrink-0" />
            <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="h-4 w-2/3 rounded bg-zinc-700" />
                <div className="h-3 w-1/3 rounded bg-zinc-700" />
            </div>
            <div className="h-4 w-16 rounded bg-zinc-700" />
        </div>
    );
};
