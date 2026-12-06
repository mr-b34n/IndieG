import React, { useCallback, useRef, useState } from "react";
import { MagnifyingGlass, Plus, X } from "@phosphor-icons/react";
import type { SquadStatus } from "@/shared/api/types";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { cn } from "@/shared/utils/cn";
import {
    countActiveSecondaryFilters,
    type GameCatalogEntry,
    type GameRailItem,
    type SquadVoiceOption,
} from "../utils/squadHelpers";
import { SquadGameDropdown } from "./SquadGameDropdown";
import { SquadFilterPopover } from "./SquadFilterPopover";

export interface SquadToolbarProps {
    viewMode: "browse" | "mine";
    isLoggedIn: boolean;
    gameRailItems: GameRailItem[];
    catalogGames: readonly GameCatalogEntry[];
    selectedGame: string | null;
    onSelectBrowse: () => void;
    onSelectAll: () => void;
    onSelectMine: () => void;
    onSelectGame: (gameQuery: string) => void;
    statusFilter: "" | SquadStatus;
    onStatusFilterChange: (status: "" | SquadStatus) => void;
    regionFilter: string;
    onRegionFilterChange: (region: string) => void;
    voiceFilter: "" | SquadVoiceOption;
    onVoiceFilterChange: (voice: "" | SquadVoiceOption) => void;
    searchQuery: string;
    onSearchQueryChange: (q: string) => void;
    isSearchOpen: boolean;
    onSearchOpenChange: (open: boolean) => void;
    onCreateClick: () => void;
}

const SquadToolbarComponent: React.FC<SquadToolbarProps> = ({
    viewMode,
    isLoggedIn,
    gameRailItems,
    catalogGames,
    selectedGame,
    onSelectBrowse,
    onSelectAll,
    onSelectMine,
    onSelectGame,
    statusFilter,
    onStatusFilterChange,
    regionFilter,
    onRegionFilterChange,
    voiceFilter,
    onVoiceFilterChange,
    searchQuery,
    onSearchQueryChange,
    isSearchOpen,
    onSearchOpenChange,
    onCreateClick,
}) => {
    const { t } = useTranslation();
    const [openMenu, setOpenMenu] = useState<"game" | "filter" | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const activeFilterCount = countActiveSecondaryFilters({
        status: statusFilter,
        region: regionFilter,
        voiceChannel: voiceFilter,
    });

    const handleOpenSearch = () => {
        setOpenMenu(null);
        onSearchOpenChange(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
    };

    const handleClearSearch = () => {
        onSearchQueryChange("");
        onSearchOpenChange(false);
    };

    const handleGameMenuOpenChange = useCallback((open: boolean) => {
        setOpenMenu(open ? "game" : null);
    }, []);

    const handleFilterMenuOpenChange = useCallback((open: boolean) => {
        setOpenMenu(open ? "filter" : null);
    }, []);

    const isGameTabActive = viewMode === "browse";
    const isMineActive = viewMode === "mine";

    return (
        <div className="flex flex-col gap-2 select-none">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center p-1 rounded-xl bg-surface-inner gap-1">
                    <SquadGameDropdown
                        isActiveTab={isGameTabActive}
                        isOpen={openMenu === "game"}
                        onOpenChange={handleGameMenuOpenChange}
                        gameRailItems={gameRailItems}
                        catalogGames={catalogGames}
                        selectedGame={selectedGame}
                        onSelectBrowse={onSelectBrowse}
                        onSelectAll={onSelectAll}
                        onSelectGame={onSelectGame}
                    />

                    {isLoggedIn && (
                        <button
                            type="button"
                            onClick={() => {
                                setOpenMenu(null);
                                onSelectMine();
                            }}
                            className={cn(
                                "shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                                isMineActive
                                    ? "bg-brand-600 dark:bg-brand-700 text-white shadow-xs"
                                    : "text-text-muted hover:text-text hover:bg-surface-hover/70"
                            )}
                        >
                            <span>{t("squad.toolbar.mySquadsTab")}</span>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 ml-auto shrink-0">
                    {isSearchOpen ? (
                        <div className="relative flex items-center">
                            <MagnifyingGlass className="size-3.5 text-text-faint absolute left-2.5 pointer-events-none" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => onSearchQueryChange(e.target.value)}
                                onBlur={() => {
                                    if (!searchQuery.trim()) {
                                        if (searchQuery) onSearchQueryChange("");
                                        onSearchOpenChange(false);
                                    }
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") handleClearSearch();
                                }}
                                placeholder={t("squad.toolbar.searchPlaceholder")}
                                aria-label={t("squad.toolbar.searchAria")}
                                className="w-40 sm:w-52 h-8 rounded-full bg-surface-inner pl-8 pr-7 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                            />
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                aria-label={t("squad.toolbar.closeSearchAria")}
                                className="absolute right-1.5 size-5 rounded-full flex items-center justify-center text-text-faint hover:text-text hover:bg-surface-hover cursor-pointer"
                            >
                                <X className="size-3" />
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={handleOpenSearch}
                            title={t("squad.toolbar.searchTitle")}
                            aria-label={t("squad.toolbar.openSearchAria")}
                            className="size-8 rounded-full bg-surface-inner hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <MagnifyingGlass className="size-3.5" />
                        </button>
                    )}

                    <SquadFilterPopover
                        isOpen={openMenu === "filter"}
                        onOpenChange={handleFilterMenuOpenChange}
                        activeFilterCount={activeFilterCount}
                        statusFilter={statusFilter}
                        onStatusFilterChange={onStatusFilterChange}
                        regionFilter={regionFilter}
                        onRegionFilterChange={onRegionFilterChange}
                        voiceFilter={voiceFilter}
                        onVoiceFilterChange={onVoiceFilterChange}
                    />

                    <button
                        type="button"
                        onClick={() => {
                            setOpenMenu(null);
                            onCreateClick();
                        }}
                        className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                        <Plus className="size-3.5" weight="bold" />
                        <span>{t("squad.toolbar.createButton")}</span>
                    </button>
                </div>
            </div>

            {(activeFilterCount > 0 || (searchQuery.trim() && !isSearchOpen)) && (
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                    {statusFilter && (
                        <button
                            type="button"
                            onClick={() => onStatusFilterChange("")}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                        >
                            <span>
                                {statusFilter === "open"
                                    ? t("squad.toolbar.statusOpen")
                                    : statusFilter === "full"
                                      ? t("squad.toolbar.statusFull")
                                      : t("squad.toolbar.statusClosed")}
                            </span>
                            <X className="size-3" />
                        </button>
                    )}
                    {regionFilter !== "ALL" && (
                        <button
                            type="button"
                            onClick={() => onRegionFilterChange("ALL")}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                        >
                            <span>{t("squad.toolbar.regionPill", { region: regionFilter })}</span>
                            <X className="size-3" />
                        </button>
                    )}
                    {voiceFilter && (
                        <button
                            type="button"
                            onClick={() => onVoiceFilterChange("")}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                        >
                            <span>
                                {t("squad.toolbar.voicePill", {
                                    voice:
                                        voiceFilter === "discord"
                                            ? t("squad.voice.discord")
                                            : voiceFilter === "game"
                                              ? t("squad.voice.inGame")
                                              : t("squad.voice.none"),
                                })}
                            </span>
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

export const SquadToolbar = React.memo(SquadToolbarComponent);
