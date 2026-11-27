import React from "react";

interface SquadSkeletonProps {
    count?: number;
}

export const SquadSkeleton: React.FC<SquadSkeletonProps> = ({ count = 5 }) => {
    return (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Đang tải danh sách tổ đội">
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="relative h-[76px] w-full rounded-2xl bg-surface-inner/80 overflow-hidden px-4 py-3.5 flex items-center justify-between gap-4"
                >
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-24 rounded-md skeleton-fb" />
                            <div className="h-4 w-48 max-w-[60%] rounded-md skeleton-fb" />
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-12 rounded-full skeleton-fb" />
                            <div className="h-4 w-16 rounded-full skeleton-fb" />
                            <div className="h-4 w-14 rounded-full skeleton-fb" />
                        </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex items-center gap-1">
                            {Array.from({ length: 5 }).map((__, pipIdx) => (
                                <div key={pipIdx} className="w-1.5 h-3.5 rounded-full skeleton-fb" />
                            ))}
                        </div>
                        <div className="h-8 w-20 rounded-full skeleton-fb" />
                    </div>
                </div>
            ))}
        </div>
    );
};
