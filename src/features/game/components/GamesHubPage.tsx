import React from "react";
import { useNavigate } from "@tanstack/react-router";
import {
    ArrowClockwise,
    BookmarkSimple,
    Compass,
    GameController as Gamepad2,
    Plus,
    SignIn,
    WarningCircle,
} from "@phosphor-icons/react";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { Pagination } from "@/shared/components/ui/Pagination";
import { DISCOVER_PAGE_LIMIT, useMyGamesHub } from "../hooks/useMyGamesHub";
import type { GameData } from "../types";
import { isGameOwnedInIndex, isSlugOrAliasInSet, resolveLibraryGameSlug } from "../utils/gameHubHelpers";
import { GameCard } from "./GameCard";
import { GameGridSkeleton } from "./GameCardSkeleton";
import { LibraryGameCard } from "./LibraryGameCard";
import { LibraryGameModal } from "./LibraryGameModal";
import { MyGamesToolbar } from "./MyGamesToolbar";

interface HubStateBoxProps {
    icon: React.ReactNode;
    title: string;
    description?: string;
    actions?: React.ReactNode;
}

const HubStateBox: React.FC<HubStateBoxProps> = ({ icon, title, description, actions }) => (
    <div className="w-full bg-surface-inner/40 rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center justify-center gap-3">
        {icon}
        <h3 className="text-base font-bold text-text">{title}</h3>
        {description && (
            <p className="text-xs text-text-muted max-w-md leading-relaxed">{description}</p>
        )}
        {actions && <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">{actions}</div>}
    </div>
);

export const GamesHubPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    useDocumentTitle(t("common.game"));

    const hub = useMyGamesHub();

    const renderCatalogCards = (games: readonly GameData[]) => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {games.map((game) => {
                const slugLower = game.slug.toLowerCase();
                const aliases = game.appid ? [String(game.appid)] : undefined;
                return (
                    <GameCard
                        key={`${game.appid || game.slug}`}
                        game={game}
                        isFollowing={isSlugOrAliasInSet(hub.followedSet, slugLower, game.appid)}
                        onToggleFollow={(g) => hub.toggleFollowGame(g.slug, aliases)}
                        isPinned={isSlugOrAliasInSet(hub.pinnedSet, slugLower, game.appid)}
                        onTogglePin={(g) => hub.handleTogglePin(g.slug, g.name, aliases)}
                        isInLibrary={isGameOwnedInIndex(game, hub.ownershipIndex)}
                        isAddingToLibrary={hub.addingSlugSet.has(slugLower)}
                        onAddToLibrary={hub.handleQuickAddToLibrary}
                    />
                );
            })}
        </div>
    );

    const renderEmptySearch = () => (
        <HubStateBox
            icon={<Gamepad2 className="w-8 h-8 text-text-faint" />}
            title={t("game.noGamesFound")}
            description={t("game.noGamesFoundDesc")}
            actions={
                hub.hasActiveFilters ? (
                    <button
                        type="button"
                        onClick={hub.resetFilters}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text transition-colors cursor-pointer"
                    >
                        <ArrowClockwise className="w-3.5 h-3.5" />
                        <span>{t("game.myGames.clearFilters")}</span>
                    </button>
                ) : undefined
            }
        />
    );

    const renderErrorBox = (onRetry: () => void) => (
        <HubStateBox
            icon={<WarningCircle className="w-9 h-9 text-rose-400" />}
            title={t("game.myGames.loadErrorTitle")}
            actions={
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-bold text-text transition-colors cursor-pointer"
                >
                    <ArrowClockwise className="w-3.5 h-3.5" />
                    <span>{t("game.myGames.retry")}</span>
                </button>
            }
        />
    );

    return (
        <div className="w-full pb-16 flex flex-col gap-5 animate-fade-in">
            <MyGamesToolbar
                activeTab={hub.activeTab}
                onTabChange={hub.handleTabChange}
                isLoggedIn={hub.isLoggedIn}
                searchQuery={hub.searchQuery}
                onSearchChange={hub.setSearchQuery}
                libraryFilter={hub.libraryFilter}
                onLibraryFilterChange={hub.setLibraryFilter}
                librarySort={hub.librarySort}
                onLibrarySortChange={hub.setLibrarySort}
                catalogFilter={hub.catalogFilter}
                onCatalogFilterChange={hub.setCatalogFilter}
                catalogSort={hub.catalogSort}
                onCatalogSortChange={hub.setCatalogSort}
                onOpenAddModal={hub.openAddModal}
            />

            {hub.activeTab === "library" && (
                <>
                    {!hub.isLoggedIn ? (
                        <HubStateBox
                            icon={<Gamepad2 className="w-10 h-10 text-primary/70" />}
                            title={t("game.myGames.guestLibraryTitle")}
                            description={t("game.myGames.guestLibraryDesc")}
                            actions={
                                <>
                                    <button
                                        type="button"
                                        onClick={() => navigate({ to: "/auth" })}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                                    >
                                        <SignIn className="w-4 h-4" />
                                        <span>{t("authenticate.login")}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => hub.handleTabChange("discover")}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text transition-colors cursor-pointer"
                                    >
                                        <Compass className="w-4 h-4" />
                                        <span>{t("game.myGames.browseCatalog")}</span>
                                    </button>
                                </>
                            }
                        />
                    ) : hub.isLibraryLoading && hub.libraryGames.length === 0 ? (
                        <GameGridSkeleton count={6} />
                    ) : hub.isLibraryError ? (
                        renderErrorBox(() => void hub.refetchLibrary())
                    ) : hub.libraryGames.length === 0 ? (
                        <HubStateBox
                            icon={<Gamepad2 className="w-10 h-10 text-text-faint" />}
                            title={t("game.myGames.emptyLibraryTitle")}
                            description={t("game.myGames.emptyLibraryDesc")}
                            actions={
                                <>
                                    <button
                                        type="button"
                                        onClick={hub.openAddModal}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" weight="bold" />
                                        <span>{t("game.myGames.addFirstGame")}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => hub.handleTabChange("discover")}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text transition-colors cursor-pointer"
                                    >
                                        <Compass className="w-4 h-4" />
                                        <span>{t("game.myGames.browseCatalog")}</span>
                                    </button>
                                </>
                            }
                        />
                    ) : (
                        <>
                            {hub.filteredLibraryGames.length === 0 ? (
                                renderEmptySearch()
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                                    {hub.filteredLibraryGames.map((entry) => {
                                        const slug = resolveLibraryGameSlug(entry, hub.catalogGames);
                                        const aliases = entry.gameAppid ? [String(entry.gameAppid)] : undefined;

                                        return (
                                            <LibraryGameCard
                                                key={entry.id}
                                                entry={entry}
                                                catalogGames={hub.catalogGames}
                                                isPinned={isSlugOrAliasInSet(hub.pinnedSet, slug, entry.gameAppid)}
                                                isFollowing={isSlugOrAliasInSet(hub.followedSet, slug, entry.gameAppid)}
                                                onTogglePin={(targetSlug, name) => hub.handleTogglePin(targetSlug, name, aliases)}
                                                onToggleFollow={(targetSlug) => hub.toggleFollowGame(targetSlug, aliases)}
                                                onEdit={hub.openEditModal}
                                                onDelete={hub.handleDeleteLibraryGame}
                                                isDeleting={hub.deletingId === entry.id}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </>
            )}

            {hub.activeTab === "following" && (
                <>
                    {hub.followedSlugs.length === 0 ? (
                        <HubStateBox
                            icon={<BookmarkSimple className="w-10 h-10 text-text-faint" />}
                            title={t("game.myGames.emptyFollowingTitle")}
                            description={t("game.myGames.emptyFollowingDesc")}
                            actions={
                                <button
                                    type="button"
                                    onClick={() => hub.handleTabChange("discover")}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                    <Compass className="w-4 h-4" />
                                    <span>{t("game.myGames.browseCatalog")}</span>
                                </button>
                            }
                        />
                    ) : hub.filteredFollowingGames.length === 0 ? (
                        renderEmptySearch()
                    ) : (
                        renderCatalogCards(hub.filteredFollowingGames)
                    )}
                </>
            )}

            {hub.activeTab === "discover" && (
                <>
                    {(hub.isCatalogLoading && hub.catalogGames.length === 0) ||
                    (hub.isRemoteDiscoverSearch && hub.isDiscoverSearching && !hub.hasRemoteSearchData) ? (
                        <GameGridSkeleton count={6} />
                    ) : hub.isCatalogError && hub.catalogGames.length === 0 ? (
                        renderErrorBox(() => void hub.refetchCatalog())
                    ) : hub.filteredDiscoverGames.length === 0 ? (
                        renderEmptySearch()
                    ) : (
                        <>
                            {renderCatalogCards(hub.filteredDiscoverGames)}

                            {!hub.isRemoteDiscoverSearch && hub.discoverPagination.totalPages > 1 && (
                                <Pagination
                                    currentPage={hub.discoverPagination.page}
                                    totalPages={hub.discoverPagination.totalPages}
                                    totalItems={hub.discoverPagination.total}
                                    itemsPerPage={DISCOVER_PAGE_LIMIT}
                                    onPageChange={hub.setDiscoverPage}
                                />
                            )}
                        </>
                    )}
                </>
            )}

            <LibraryGameModal
                isOpen={hub.isModalOpen}
                onClose={hub.closeModal}
                editingEntry={hub.editingEntry}
                catalogGames={hub.catalogGames}
                existingLibraryGames={hub.libraryGames}
                isSubmitting={hub.isSavingModal}
                onSave={hub.handleSaveModal}
            />
        </div>
    );
};
