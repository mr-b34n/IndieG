import React from "react";
import {
    Books,
    BookmarkSimple,
    Compass,
    MagnifyingGlass,
    Plus,
    SortAscending,
    X,
} from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { TabBar } from "@/shared/components/ui/TabBar";
import { cn } from "@/shared/utils/cn";
import type {
    CatalogFilterType,
    CatalogSortType,
    LibraryFilterType,
    LibrarySortType,
    MyGamesTabType,
} from "../utils/gameHubHelpers";

export interface MyGamesToolbarProps {
    activeTab: MyGamesTabType;
    onTabChange: (tab: MyGamesTabType) => void;
    isLoggedIn: boolean;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    libraryFilter: LibraryFilterType;
    onLibraryFilterChange: (filter: LibraryFilterType) => void;
    librarySort: LibrarySortType;
    onLibrarySortChange: (sort: LibrarySortType) => void;
    catalogFilter: CatalogFilterType;
    onCatalogFilterChange: (filter: CatalogFilterType) => void;
    catalogSort: CatalogSortType;
    onCatalogSortChange: (sort: CatalogSortType) => void;
    onOpenAddModal: () => void;
}

export const MyGamesToolbar: React.FC<MyGamesToolbarProps> = ({
    activeTab,
    onTabChange,
    isLoggedIn,
    searchQuery,
    onSearchChange,
    libraryFilter,
    onLibraryFilterChange,
    librarySort,
    onLibrarySortChange,
    catalogFilter,
    onCatalogFilterChange,
    catalogSort,
    onCatalogSortChange,
    onOpenAddModal,
}) => {
    const { t } = useTranslation();

    const tabs: { id: MyGamesTabType; label: string; icon: React.ReactNode }[] = [
        {
            id: "library",
            label: t("game.myGames.tabLibrary"),
            icon: <Books className="w-3.5 h-3.5" />,
        },
        {
            id: "following",
            label: t("game.myGames.tabFollowing"),
            icon: <BookmarkSimple className="w-3.5 h-3.5" />,
        },
        {
            id: "discover",
            label: t("game.myGames.tabDiscover"),
            icon: <Compass className="w-3.5 h-3.5" />,
        },
    ];

    const libraryFilters: { id: LibraryFilterType; label: string }[] = [
        { id: "all", label: t("game.filterAll") },
        { id: "playing", label: t("game.myGames.filterPlaying") },
        { id: "unplayed", label: t("game.myGames.filterUnplayed") },
        { id: "completed", label: t("game.myGames.filterCompleted") },
        { id: "has_community", label: t("game.myGames.filterHasCommunity") },
    ];

    const catalogFilters: { id: CatalogFilterType; label: string }[] = [
        { id: "all", label: t("game.filterAll") },
        { id: "pinned", label: t("game.myGames.filterPinned") },
        ...(activeTab === "discover"
            ? [{ id: "followed" as const, label: t("game.myGames.filterFollowed") }]
            : []),
        { id: "has_community", label: t("game.myGames.filterHasCommunity") },
    ];

    return (
        <div className="flex flex-col gap-3 select-none">
            {/* Top row: Tabs + Search + Add CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <TabBar
                    items={tabs}
                    value={activeTab}
                    onChange={onTabChange}
                    ariaLabel={t("game.myGames.tabsAria", { defaultValue: "Game library sections" })}
                    variant="segmented"
                    layout="scroll"
                    className="self-start"
                />

                <div className="flex items-center gap-2 flex-1 sm:flex-initial sm:justify-end">
                    <div className="relative flex-1 sm:w-64">
                        <MagnifyingGlass className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={
                                activeTab === "discover"
                                    ? t("game.myGames.searchDiscoverPlaceholder")
                                    : t("game.myGames.searchMyGamesPlaceholder")
                            }
                            aria-label={t("common.search")}
                            className="w-full bg-surface-inner rounded-xl pl-8.5 pr-8 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => onSearchChange("")}
                                title={t("common.close")}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-0.5"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {isLoggedIn && (
                        <button
                            type="button"
                            onClick={onOpenAddModal}
                            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer active:scale-95 shadow-xs"
                        >
                            <Plus className="w-3.5 h-3.5" weight="bold" />
                            <span>{t("game.myGames.addGame")}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Bottom row: Filter pills & Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center flex-wrap gap-1.5">
                    {activeTab === "library"
                        ? libraryFilters.map((f) => {
                              const isSelected = libraryFilter === f.id;
                              return (
                                  <button
                                      key={f.id}
                                      type="button"
                                      onClick={() => onLibraryFilterChange(f.id)}
                                      className={cn(
                                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer",
                                          isSelected
                                              ? "bg-primary/15 text-primary"
                                              : "bg-surface-inner/60 text-text-muted hover:text-text hover:bg-surface-inner"
                                      )}
                                  >
                                      {f.label}
                                  </button>
                              );
                          })
                        : catalogFilters.map((f) => {
                              const isSelected = catalogFilter === f.id;
                              return (
                                  <button
                                      key={f.id}
                                      type="button"
                                      onClick={() => onCatalogFilterChange(f.id)}
                                      className={cn(
                                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer",
                                          isSelected
                                              ? "bg-primary/15 text-primary"
                                              : "bg-surface-inner/60 text-text-muted hover:text-text hover:bg-surface-inner"
                                      )}
                                  >
                                      {f.label}
                                  </button>
                              );
                          })}
                </div>

                {/* Sort dropdown */}
                <div className="inline-flex items-center gap-1.5 bg-surface-inner/70 rounded-lg px-2.5 py-1 text-[11px] text-text-muted">
                    <SortAscending className="w-3.5 h-3.5 text-text-faint shrink-0" />
                    {activeTab === "library" ? (
                        <select
                            value={librarySort}
                            onChange={(e) => onLibrarySortChange(e.target.value as LibrarySortType)}
                            aria-label={t("game.myGames.sortLabel")}
                            className="bg-transparent text-text font-semibold focus:outline-none cursor-pointer pr-1"
                        >
                            <option value="hours_desc" className="bg-surface text-text">
                                {t("game.myGames.sortHoursDesc")}
                            </option>
                            <option value="completion_desc" className="bg-surface text-text">
                                {t("game.myGames.sortCompletionDesc")}
                            </option>
                            <option value="name_asc" className="bg-surface text-text">
                                {t("game.myGames.sortNameAsc")}
                            </option>
                        </select>
                    ) : (
                        <select
                            value={catalogSort}
                            onChange={(e) => onCatalogSortChange(e.target.value as CatalogSortType)}
                            aria-label={t("game.myGames.sortLabel")}
                            className="bg-transparent text-text font-semibold focus:outline-none cursor-pointer pr-1"
                        >
                            <option value="default" className="bg-surface text-text">
                                {t("game.myGames.sortDefault")}
                            </option>
                            <option value="name_asc" className="bg-surface text-text">
                                {t("game.myGames.sortNameAsc")}
                            </option>
                        </select>
                    )}
                </div>
            </div>
        </div>
    );
};
