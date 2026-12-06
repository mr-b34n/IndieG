export const ProfileSkeleton = () => (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-5 pb-20 animate-fade-in" aria-busy="true">
        {/* Hero Skeleton */}
        <div className="w-full h-[240px] sm:h-[268px] rounded-2xl bg-surface overflow-hidden relative p-6 flex items-end justify-between">
            <div className="flex items-end gap-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full skeleton-fb shrink-0" />
                <div className="flex flex-col gap-2.5 pb-1">
                    <div className="h-7 w-44 sm:w-56 rounded-xl skeleton-fb" />
                    <div className="h-4 w-32 rounded-lg skeleton-fb" />
                </div>
            </div>
            <div className="hidden sm:flex items-center gap-2">
                <div className="h-9 w-28 rounded-xl skeleton-fb" />
                <div className="h-9 w-24 rounded-xl skeleton-fb" />
            </div>
        </div>

        {/* 2-Column Body Skeleton */}
        <div className="flex flex-col lg:flex-row items-start gap-5">
            {/* Left Identity Rail */}
            <div className="w-full lg:w-[360px] shrink-0 flex flex-col gap-4">
                <div className="bg-surface rounded-2xl p-5 flex flex-col gap-3">
                    <div className="h-4 w-24 rounded-lg skeleton-fb" />
                    <div className="h-3.5 w-full rounded-lg skeleton-fb" />
                    <div className="h-3.5 w-4/5 rounded-lg skeleton-fb" />
                    <div className="h-3.5 w-3/5 rounded-lg skeleton-fb" />
                </div>
                <div className="bg-surface rounded-2xl p-5 flex flex-col gap-2.5">
                    <div className="h-4 w-32 rounded-lg skeleton-fb" />
                    <div className="h-9 w-full rounded-xl skeleton-fb" />
                    <div className="h-9 w-full rounded-xl skeleton-fb" />
                </div>
            </div>

            {/* Right Content Stage */}
            <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
                <div className="h-12 w-full rounded-full bg-surface p-1.5 flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="h-8 w-20 rounded-full skeleton-fb" />
                    ))}
                </div>
                <div className="bg-surface rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeleton-fb" />
                        <div className="flex flex-col gap-1.5">
                            <div className="h-4 w-32 rounded-lg skeleton-fb" />
                            <div className="h-3 w-20 rounded-lg skeleton-fb" />
                        </div>
                    </div>
                    <div className="h-4 w-full rounded-lg skeleton-fb" />
                    <div className="h-4 w-5/6 rounded-lg skeleton-fb" />
                    <div className="h-44 w-full rounded-xl skeleton-fb" />
                </div>
            </div>
        </div>
    </div>
);
