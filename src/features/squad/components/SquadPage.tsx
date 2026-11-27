import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { UsersThree, Plus, ArrowClockwise } from "@phosphor-icons/react";
import type { CreateSquadDto, GameDto, SquadDto, SquadStatus } from "@/shared/api/types";
import { mapGameDtoToGameData } from "@/shared/api/types";
import { useGamesQuery } from "@/shared/api/useQueries";
import { useAuthStore } from "@/features/auth";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { Pagination } from "@/shared/components/ui/Pagination";
import {
    useMySquadsQuery,
    useSquadGameRailQuery,
    useSquadMutations,
    useSquadsQuery,
} from "../hooks/useSquadQueries";
import {
    buildGameCatalogMap,
    extractGameRailItems,
    filterSquadsClientSide,
    resolveSquadGameVisual,
    type GameCatalogEntry,
} from "../utils/squadHelpers";
import { SquadToolbar } from "./SquadToolbar";
import { SquadLobbyRow } from "./SquadLobbyRow";
import { SquadCreateModal } from "./SquadCreateModal";
import { SquadSkeleton } from "./SquadSkeleton";

const PAGE_LIMIT = 20;

export function SquadPage() {
    useDocumentTitle("Tìm đội (Squad)");
    const navigate = useNavigate();
    const currentUser = useAuthStore((s) => s.user);
    const isLoggedIn = Boolean(currentUser);

    const [viewMode, setViewMode] = useState<"browse" | "mine">("browse");
    const [selectedGame, setSelectedGame] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<"" | SquadStatus>("");
    const [regionFilter, setRegionFilter] = useState<string>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [page, setPage] = useState(1);
    const [expandedSquadId, setExpandedSquadId] = useState<string | null>(null);
    const [busySquadId, setBusySquadId] = useState<string | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedQuery(searchQuery.trim());
        }, 200);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    // Fetch game catalog for real artwork matching & create-modal suggestions
    const { data: rawGamesData } = useGamesQuery({ limit: 50 });

    const catalogGames = useMemo<GameCatalogEntry[]>(() => {
        let items: GameDto[] = [];
        if (Array.isArray(rawGamesData)) {
            items = rawGamesData;
        } else if (rawGamesData && typeof rawGamesData === "object") {
            const obj = rawGamesData as { items?: GameDto[]; data?: GameDto[] };
            if (Array.isArray(obj.items)) items = obj.items;
            else if (Array.isArray(obj.data)) items = obj.data;
        }
        return items.map((dto) => {
            const mapped = mapGameDtoToGameData(dto);
            return {
                slug: mapped.slug,
                name: mapped.name,
                artworkUrl: mapped.bannerUrl || mapped.headerImage || mapped.backgroundImage || null,
                logoUrl: mapped.logoUrl || null,
            };
        });
    }, [rawGamesData]);

    const catalogMap = useMemo(() => buildGameCatalogMap(catalogGames), [catalogGames]);

    // Browse query (server-filtered)
    const browseParams = useMemo(
        () => ({
            page,
            limit: PAGE_LIMIT,
            game: selectedGame || undefined,
            status: statusFilter || undefined,
            region: regionFilter !== "ALL" ? regionFilter : undefined,
            q: debouncedQuery || undefined,
        }),
        [page, selectedGame, statusFilter, regionFilter, debouncedQuery]
    );

    const browseQuery = useSquadsQuery(browseParams, viewMode === "browse");
    const railQuery = useSquadGameRailQuery(viewMode === "browse");
    const myQuery = useMySquadsQuery(isLoggedIn);

    const {
        createMutation,
        joinMutation,
        leaveMutation,
        kickMutation,
        toggleStatusMutation,
        deleteMutation,
    } = useSquadMutations();

    const mySquads = useMemo(() => (Array.isArray(myQuery.data) ? myQuery.data : []), [myQuery.data]);
    const browseSquads = useMemo(
        () => (Array.isArray(browseQuery.data?.data) ? browseQuery.data.data : []),
        [browseQuery.data]
    );

    const displayedSquads = useMemo(() => {
        if (viewMode === "mine") {
            return filterSquadsClientSide(mySquads, {
                game: selectedGame,
                status: statusFilter,
                region: regionFilter,
                query: debouncedQuery,
            });
        }
        return browseSquads;
    }, [viewMode, mySquads, browseSquads, selectedGame, statusFilter, regionFilter, debouncedQuery]);

    const gameRailItems = useMemo(() => {
        const source =
            viewMode === "mine"
                ? mySquads
                : Array.isArray(railQuery.data?.data) && railQuery.data.data.length > 0
                  ? railQuery.data.data
                  : browseSquads;
        return extractGameRailItems(source, catalogMap);
    }, [viewMode, mySquads, railQuery.data, browseSquads, catalogMap]);

    const activeQuery = viewMode === "mine" ? myQuery : browseQuery;
    const isInitialLoading = activeQuery.isLoading && displayedSquads.length === 0;
    const hasError = activeQuery.isError && displayedSquads.length === 0;
    const totalPages = viewMode === "browse" ? (browseQuery.data?.meta?.totalPages ?? 1) : 1;
    const totalItems =
        viewMode === "browse"
            ? (browseQuery.data?.meta?.total ?? displayedSquads.length)
            : displayedSquads.length;

    const hasAnyFilter = Boolean(
        selectedGame || statusFilter || regionFilter !== "ALL" || debouncedQuery
    );

    const handleViewModeChange = (mode: "browse" | "mine") => {
        setViewMode(mode);
        setPage(1);
        setExpandedSquadId(null);
    };

    const handleSelectGame = (gameQuery: string | null) => {
        setSelectedGame(gameQuery);
        setPage(1);
    };

    const handleStatusChange = (status: "" | SquadStatus) => {
        setStatusFilter(status);
        setPage(1);
    };

    const handleRegionChange = (region: string) => {
        setRegionFilter(region);
        setPage(1);
    };

    const handleSearchChange = (q: string) => {
        setSearchQuery(q);
        setPage(1);
    };

    const handleClearAllFilters = () => {
        setSelectedGame(null);
        setStatusFilter("");
        setRegionFilter("ALL");
        setSearchQuery("");
        setDebouncedQuery("");
        setPage(1);
    };

    const handleOpenCreate = () => {
        if (!currentUser) {
            navigate({ to: "/auth" });
            return;
        }
        setShowCreateModal(true);
    };

    const handleCreateSubmit = async (payload: CreateSquadDto) => {
        await createMutation.mutateAsync(payload);
    };

    const runSquadAction = async (squadId: string, action: () => Promise<unknown>) => {
        setBusySquadId(squadId);
        try {
            await action();
        } finally {
            setBusySquadId(null);
        }
    };

    const handleJoin = (squadId: string) => {
        if (!currentUser) {
            navigate({ to: "/auth" });
            return;
        }
        void runSquadAction(squadId, () => joinMutation.mutateAsync(squadId));
    };

    const handleLeave = (squadId: string) => {
        void runSquadAction(squadId, () => leaveMutation.mutateAsync(squadId));
    };

    const handleKick = (squadId: string, targetUserId: string) => {
        void runSquadAction(squadId, () => kickMutation.mutateAsync({ squadId, targetUserId }));
    };

    const handleToggleStatus = (squad: SquadDto) => {
        const nextStatus: SquadStatus = squad.status === "closed" ? "open" : "closed";
        void runSquadAction(squad.id, () =>
            toggleStatusMutation.mutateAsync({ squadId: squad.id, status: nextStatus })
        );
    };

    const handleDelete = (squadId: string) => {
        void runSquadAction(squadId, async () => {
            await deleteMutation.mutateAsync(squadId);
            if (expandedSquadId === squadId) setExpandedSquadId(null);
        });
    };

    return (
        <div className="w-full space-y-3 text-text pb-12">
            {/* Compact Top Control: Visual Game Rail + Subordinate Search/Filter & Create */}
            <SquadToolbar
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                isLoggedIn={isLoggedIn}
                mySquadsCount={mySquads.length}
                totalDisplayed={totalItems}
                gameRailItems={gameRailItems}
                selectedGame={selectedGame}
                onSelectGame={handleSelectGame}
                statusFilter={statusFilter}
                onStatusFilterChange={handleStatusChange}
                regionFilter={regionFilter}
                onRegionFilterChange={handleRegionChange}
                searchQuery={searchQuery}
                onSearchQueryChange={handleSearchChange}
                onCreateClick={handleOpenCreate}
            />

            {/* Main Lobby Board — Immediately Visible, Borderless Game-Art Strips */}
            {isInitialLoading ? (
                <SquadSkeleton count={5} />
            ) : hasError ? (
                <div className="rounded-2xl bg-surface-inner/70 p-10 text-center flex flex-col items-center gap-3">
                    <p className="text-sm font-bold text-text">Không thể tải danh sách tổ đội</p>
                    <p className="text-xs text-text-muted max-w-sm">
                        {activeQuery.error instanceof Error
                            ? activeQuery.error.message
                            : "Kết nối bị gián đoạn, vui lòng thử lại."}
                    </p>
                    <button
                        type="button"
                        onClick={() => void activeQuery.refetch()}
                        className="h-8 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                        <ArrowClockwise className="size-3.5" />
                        <span>Thử lại</span>
                    </button>
                </div>
            ) : displayedSquads.length === 0 ? (
                <div className="rounded-2xl bg-gradient-to-br from-brand-50 via-surface to-brand-100/40 dark:from-[#0f223d] dark:via-[#0d1524] dark:to-[#0a0d14] text-text dark:text-white p-10 text-center flex flex-col items-center gap-3 shadow-sm">
                    <div className="size-11 rounded-2xl bg-primary/15 dark:bg-white/10 flex items-center justify-center text-primary dark:text-sky-300">
                        <UsersThree className="size-6" weight="fill" />
                    </div>
                    <p className="text-sm font-bold">
                        {hasAnyFilter
                            ? "Không có phòng nào khớp bộ lọc hiện tại"
                            : viewMode === "mine"
                              ? "Bạn chưa tham gia tổ đội nào"
                              : "Chưa có tổ đội nào đang tuyển"}
                    </p>
                    <p className="text-xs text-text-muted dark:text-white/65 max-w-sm">
                        {hasAnyFilter
                            ? "Xóa bộ lọc để xem toàn bộ phòng hoặc tự tạo phòng theo tựa game bạn muốn."
                            : "Mở phòng đầu tiên trong 10 giây để kéo đồng đội vào trận ngay."}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                        {hasAnyFilter && (
                            <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="h-8 px-4 rounded-full bg-surface-hover dark:bg-white/12 hover:bg-surface-active dark:hover:bg-white/18 text-text dark:text-white text-xs font-bold cursor-pointer transition-colors"
                            >
                                Xóa bộ lọc
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleOpenCreate}
                            className="h-8 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-primary/25 cursor-pointer transition-colors"
                        >
                            <Plus className="size-3.5" weight="bold" />
                            <span>Tạo phòng ngay</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-2.5">
                    {displayedSquads.map((squad) => {
                        const visual = resolveSquadGameVisual(
                            squad.gameName,
                            squad.gameSlug,
                            catalogMap
                        );
                        return (
                            <SquadLobbyRow
                                key={squad.id}
                                squad={squad}
                                visual={visual}
                                currentUserId={currentUser?.id}
                                isExpanded={expandedSquadId === squad.id}
                                isBusy={busySquadId === squad.id}
                                onToggleExpand={() =>
                                    setExpandedSquadId((prev) => (prev === squad.id ? null : squad.id))
                                }
                                onJoin={handleJoin}
                                onLeave={handleLeave}
                                onKick={handleKick}
                                onToggleStatus={handleToggleStatus}
                                onDelete={handleDelete}
                                onMessageLeader={(leaderId) =>
                                    navigate({
                                        to: "/messages",
                                        search: { userId: leaderId } as Record<string, unknown>,
                                    })
                                }
                                onOpenProfile={(username) =>
                                    navigate({
                                        to: "/profile/$userId",
                                        params: { userId: `@${username}` },
                                    })
                                }
                            />
                        );
                    })}

                    {viewMode === "browse" && totalPages > 1 && (
                        <Pagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            totalItems={totalItems}
                            itemsPerPage={PAGE_LIMIT}
                            className="border-t-0 pt-3"
                        />
                    )}
                </div>
            )}

            {/* Create Squad Modal */}
            <SquadCreateModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onSubmit={handleCreateSubmit}
                isSubmitting={createMutation.isPending}
                catalogGames={catalogGames}
                catalogMap={catalogMap}
            />
        </div>
    );
}
