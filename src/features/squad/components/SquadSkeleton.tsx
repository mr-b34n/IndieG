import React from "react";
import { useTranslation } from "@/shared/hooks/useTranslate";

interface SquadSkeletonProps {
    count?: number;
}

export const SquadSkeleton: React.FC<SquadSkeletonProps> = ({ count = 5 }) => {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-label={t("squad.loadingAria")}>
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="relative h-[68px] w-full rounded-2xl bg-surface-inner/80 overflow-hidden px-5 py-3 flex items-center justify-between gap-4"
                >
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                        <div className="h-4 w-56 max-w-[65%] rounded-md skeleton-fb" />
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-20 rounded-md skeleton-fb" />
                            <div className="h-3 w-12 rounded-md skeleton-fb" />
                            <div className="h-3 w-14 rounded-md skeleton-fb" />
                        </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col items-end gap-1">
                            <div className="h-3.5 w-8 rounded-md skeleton-fb" />
                            <div className="hidden sm:block h-1 w-10 rounded-full skeleton-fb" />
                        </div>
                        <div className="h-8 w-20 rounded-full skeleton-fb" />
                    </div>
                </div>
            ))}
        </div>
    );
};
