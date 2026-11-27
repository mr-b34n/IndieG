import React, { useEffect, useRef, useState } from "react";
import {
    MagnifyingGlass,
    SlidersHorizontal,
    Plus,
    X,
    Check,
    GameController,
    Sparkle,
} from "@phosphor-icons/react";
import type { SquadStatus } from "@/shared/api/types";
import { cn } from "@/shared/utils/cn";
import {
    SQUAD_REGIONS,
    countActiveSecondaryFilters,
    type GameRailItem,
} from "../utils/squadHelpers";

export interface SquadToolbarProps {
    viewMode: "browse" | "mine";
    onViewModeChange: (mode: "browse" | "mine") => void;
    isLoggedIn: boolean;
    mySquadsCount: number;
    totalDisplayed: number;
    gameRailItems: GameRailItem[];
    selectedGame: string | null;
    onSelectGame: (gameQuery: string | null) => void;
    statusFilter: "" | SquadStatus;
    onStatusFilterChange: (status: "" | SquadStatus) => void;
    regionFilter: string;
    onRegionFilterChange: (region: string) => void;
    searchQuery: string;
    onSearchQueryChange: (q: string) => void;
    onCreateClick: () => void;
}

const STATUS_OPTIONS: readonly { value: "" | SquadStatus; label: string }[] = [
    { value: "", label: "Đang mở & Đủ slot" },
    { value: "open", label: "Chỉ đang tuyển" },
    { value: "full", label: "Đã đủ người" },
];

export const SquadToolbar: React.FC<SquadToolbarProps> = ({
    viewMode,
    onViewModeChange,
    isLoggedIn,
    mySquadsCount,
    totalDisplayed,
    gameRailItems,
    selectedGame,
    onSelectGame,
    statusFilter,
    onStatusFilterChange,
    regionFilter,
    onRegionFilterChange,
    searchQuery,
    onSearchQueryChange,
    onCreateClick,
}) => {
    const [isSearchOpen, setIsSearchOpen] = useState(Boolean(searchQuery));
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterPopoverRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const activeFilterCount = countActiveSecondaryFilters({
        status: statusFilter,
        region: regionFilter,
    });

    useEffect(() => {
        if (!isFilterOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target as Node)) {
                setIsFilterOpen(false);
            }
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsFilterOpen(false);
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [isFilterOpen]);

    const handleOpenSearch = () => {
        setIsSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
    };

    const handleClearSearch = () => {
        onSearchQueryChange("");
        setIsSearchOpen(false);
    };

    const resetSecondaryFilters = () => {
        onStatusFilterChange("");
        onRegionFilterChange("ALL");
    };

    return (
        <div className="flex flex-col gap-2.5 select-none">
            {/* Row 1: Visual Game Quick-Rail (Immediately foregrounds active games) */}
            {gameRailItems.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 scroll-fade-mask pr-6">
                    <button
                        type="button"
                        onClick={() => onSelectGame(null)}
                        className={cn(
                            "shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                            selectedGame === null
                                ? "bg-primary text-white shadow-md shadow-primary/25"
                                : "bg-surface-inner text-text-muted hover:bg-surface-hover hover:text-text"
                        )}
                    >
                        <Sparkle className="size-3.5 shrink-0" weight={selectedGame === null ? "fill" : "regular"} />
                        <span>Tất cả</span>
                    </button>

                    {gameRailItems.map((item) => {
                        const isActive =
                            selectedGame !== null &&
                            selectedGame.trim().toLowerCase() === item.gameQuery.trim().toLowerCase();

                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => onSelectGame(isActive ? null : item.gameQuery)}
                                className={cn(
                                    "group relative shrink-0 h-9 pl-2 pr-3 rounded-xl overflow-hidden inline-flex items-center gap-2 text-xs font-bold transition-all cursor-pointer",
                                    isActive
                                        ? "ring-2 ring-primary text-white shadow-md shadow-primary/25"
                                        : "text-white/90 hover:text-white hover:brightness-110"
                                )}
                            >
                                {/* Rich game gradient base + artwork overlay (gracefully falls back if image fails) */}
                                <span
                                    className={cn(
                                        "absolute inset-0 bg-gradient-to-r",
                                        item.gradientClass
                                    )}
                                />
                                {item.artworkUrl && (
                                    <>
                                        <img
                                            src={item.artworkUrl}
                                            alt=""
                                            loading="lazy"
                                            onError={(e) => {
                                                e.currentTarget.style.display = "none";
                                            }}
                                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                        <span
                                            className={cn(
                                                "absolute inset-0 transition-opacity",
                                                isActive
                                                    ? "bg-gradient-to-r from-[#0a192f]/80 via-[#0a192f]/75 to-primary/50"
                                                    : "bg-gradient-to-r from-black/70 via-black/65 to-black/75 group-hover:from-black/60"
                                            )}
                                        />
                                    </>
                                )}

                                <span className="relative z-10 inline-flex items-center gap-1.5">
                                    <span className={cn("size-2 rounded-full shrink-0", item.accentClass)} />
                                    <span className="max-w-[132px] truncate">{item.label}</span>
                                    <span
                                        className={cn(
                                            "px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none",
                                            isActive
                                                ? "bg-white/20 text-white"
                                                : "bg-white/12 text-white/80"
                                        )}
                                    >
                                        {item.count}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Row 2: Slim Subordinate Control Strip (Tabs left, quiet search/filter + CTA right) */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                    <div className="inline-flex items-center p-0.5 rounded-xl bg-surface-inner">
                        <button
                            type="button"
                            onClick={() => onViewModeChange("browse")}
                            className={cn(
                                "px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors cursor-pointer",
                                viewMode === "browse"
                                    ? "bg-surface text-text shadow-xs"
                                    : "text-text-muted hover:text-text"
                            )}
                        >
                            Khám phá
                        </button>
                        {isLoggedIn && (
                            <button
                                type="button"
                                onClick={() => onViewModeChange("mine")}
                                className={cn(
                                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors cursor-pointer",
                                    viewMode === "mine"
                                        ? "bg-surface text-text shadow-xs"
                                        : "text-text-muted hover:text-text"
                                )}
                            >
                                <span>Đội của tôi</span>
                                {mySquadsCount > 0 && (
                                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums bg-primary/15 text-primary">
                                        {mySquadsCount}
                                    </span>
                                )}
                            </button>
                        )}
                    </div>

                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-text-faint pl-1 tabular-nums">
                        <GameController className="size-3.5 opacity-70" />
                        <span>{totalDisplayed} phòng</span>
                    </span>
                </div>

                {/* Right: Quiet Search + Filter Popover + Primary Create Button */}
                <div className="flex items-center gap-1.5 ml-auto">
                    {isSearchOpen ? (
                        <div className="relative flex items-center">
                            <MagnifyingGlass className="size-3.5 text-text-faint absolute left-2.5 pointer-events-none" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => onSearchQueryChange(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") handleClearSearch();
                                }}
                                placeholder="Tìm game, tiêu đề..."
                                aria-label="Tìm phòng tổ đội"
                                className="w-40 sm:w-52 h-8 rounded-full bg-surface-inner pl-8 pr-7 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                            />
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                aria-label="Đóng tìm kiếm"
                                className="absolute right-1.5 size-5 rounded-full flex items-center justify-center text-text-faint hover:text-text hover:bg-surface-hover cursor-pointer"
                            >
                                <X className="size-3" />
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={handleOpenSearch}
                            title="Tìm kiếm"
                            aria-label="Mở tìm kiếm"
                            className="size-8 rounded-full bg-surface-inner hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <MagnifyingGlass className="size-3.5" />
                        </button>
                    )}

                    {/* Secondary Filter Popover */}
                    <div ref={filterPopoverRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setIsFilterOpen((prev) => !prev)}
                            title="Bộ lọc phụ"
                            aria-label="Mở bộ lọc khu vực và trạng thái"
                            aria-expanded={isFilterOpen}
                            className={cn(
                                "relative h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer",
                                activeFilterCount > 0 || isFilterOpen
                                    ? "bg-primary/15 text-primary"
                                    : "bg-surface-inner hover:bg-surface-hover text-text-muted hover:text-text"
                            )}
                        >
                            <SlidersHorizontal className="size-3.5" />
                            {activeFilterCount > 0 && (
                                <span className="text-[11px] font-bold tabular-nums">{activeFilterCount}</span>
                            )}
                        </button>

                        {isFilterOpen && (
                            <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-[#161922] text-white shadow-2xl shadow-black/50 p-3.5 z-50 space-y-3.5 animate-fade-in">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-white/60">Trạng thái</span>
                                        {activeFilterCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={resetSecondaryFilters}
                                                className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                                            >
                                                Đặt lại
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        {STATUS_OPTIONS.map((opt) => {
                                            const active = statusFilter === opt.value;
                                            return (
                                                <button
                                                    key={opt.value || "all"}
                                                    type="button"
                                                    onClick={() => onStatusFilterChange(opt.value)}
                                                    className={cn(
                                                        "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left",
                                                        active
                                                            ? "bg-primary/20 text-sky-300 font-semibold"
                                                            : "text-white/80 hover:bg-white/8 hover:text-white"
                                                    )}
                                                >
                                                    <span>{opt.label}</span>
                                                    {active && <Check className="size-3.5 text-sky-400" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <span className="text-[11px] font-bold text-white/60 block">Khu vực</span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {SQUAD_REGIONS.map((region) => {
                                            const active = regionFilter === region;
                                            return (
                                                <button
                                                    key={region}
                                                    type="button"
                                                    onClick={() => onRegionFilterChange(region)}
                                                    className={cn(
                                                        "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                                                        active
                                                            ? "bg-primary text-white"
                                                            : "bg-white/8 text-white/75 hover:bg-white/14 hover:text-white"
                                                    )}
                                                >
                                                    {region === "ALL" ? "Mọi khu vực" : region}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Primary CTA */}
                    <button
                        type="button"
                        onClick={onCreateClick}
                        className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-primary/25 transition-colors cursor-pointer shrink-0"
                    >
                        <Plus className="size-3.5" weight="bold" />
                        <span>Tạo phòng</span>
                    </button>
                </div>
            </div>

            {/* Active secondary filter summary pills — completely invisible when untouched */}
            {(activeFilterCount > 0 || (searchQuery.trim() && !isSearchOpen)) && (
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                    {statusFilter && (
                        <button
                            type="button"
                            onClick={() => onStatusFilterChange("")}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                        >
                            <span>{statusFilter === "open" ? "Chỉ đang tuyển" : "Đã đủ người"}</span>
                            <X className="size-3" />
                        </button>
                    )}
                    {regionFilter !== "ALL" && (
                        <button
                            type="button"
                            onClick={() => onRegionFilterChange("ALL")}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                        >
                            <span>Khu vực: {regionFilter}</span>
                            <X className="size-3" />
                        </button>
                    )}
                    {searchQuery.trim() && !isSearchOpen && (
                        <button
                            type="button"
                            onClick={handleClearSearch}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-inner text-text-muted font-semibold hover:text-text cursor-pointer transition-colors"
                        >
                            <span>"{searchQuery.trim()}"</span>
                            <X className="size-3" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
