import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useHotkeys } from "@/shared/hooks/useHotkeys";
import { usePostsStore } from "@/features/post";
import { useCommunitiesStore } from "@/features/community";
import { useGameStore } from "@/features/game";
import { useAuthStore } from "@/features/auth";
import { fetchSearchResults } from "../api/searchApi";
import {
    type SearchTabCategory,
    type SearchResponse,
    type SearchUser,
    normalizeTabCategory,
} from "../types";
import {
    useSendFriendRequestMutation,
    useCancelFriendRequestMutation,
    useUnfriendMutation,
} from "@/shared/api/useQueries";
import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchGamesSection } from "./results/SearchGamesSection";
import { SearchCommunitiesSection } from "./results/SearchCommunitiesSection";
import { SearchUsersSection } from "./results/SearchUsersSection";
import { SearchPostsSection } from "./results/SearchPostsSection";

const PAGE_SIZE = 10;

export const SearchResultsPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const sendFriendRequestMutation = useSendFriendRequestMutation();
    const cancelFriendRequestMutation = useCancelFriendRequestMutation();
    const unfriendMutation = useUnfriendMutation();

    const searchParams = useSearch({ strict: false }) as {
        q?: string;
        tab?: SearchTabCategory;
        type?: SearchTabCategory;
        page?: number;
    };

    const initialQuery = searchParams.q || "";
    const activeTab = normalizeTabCategory(searchParams.type || searchParams.tab || "all");
    const currentPage = Number(searchParams.page) || 1;

    const [, startTransition] = useTransition();

    // Data stores for client fallback context (atomic selectors)
    const posts = usePostsStore((state) => state.posts);
    const toggleJoinCommunity = useCommunitiesStore((state) => state.toggleJoinCommunity);
    const followedSlugs = useGameStore((state) => state.followedSlugs);
    const toggleFollowGame = useGameStore((state) => state.toggleFollowGame);
    const requireVerifiedEmail = useAuthStore((state) => state.requireVerifiedEmail);

    // Local state for friends management in user search results
    const [usersList, setUsersList] = useState<SearchUser[]>([]);

    // Keep client context in ref to avoid re-triggering search effect on background store changes
    const clientContextRef = useRef({ posts, communities: [], users: usersList });
    useEffect(() => {
        clientContextRef.current = { posts, communities: [], users: usersList };
    }, [posts, usersList]);

    // Response state from API
    const [searchData, setSearchData] = useState<SearchResponse>({
        success: true,
        query: initialQuery,
        type: activeTab,
        pagination: {
            page: currentPage,
            size: PAGE_SIZE,
            total: 0,
            totalPages: 0,
            hasMore: false,
        },
        data: {
            posts: [],
            users: [],
            communities: [],
            games: [],
        },
        meta: {
            totalPosts: 0,
            totalUsers: 0,
            totalCommunities: 0,
            totalGames: 0,
        },
    });

    // Persistent category counts across tab switches for current query
    const [categoryCounts, setCategoryCounts] = useState({
        totalPosts: 0,
        totalUsers: 0,
        totalCommunities: 0,
        totalGames: 0,
    });
    const lastQueryForCountsRef = useRef(initialQuery.trim());

    const [isLoading, setIsLoading] = useState(false);

    // Fetch search results from /api/search
    useEffect(() => {
        const cleanQuery = initialQuery.trim();
        let isMounted = true;

        if (!cleanQuery) {
            Promise.resolve().then(() => {
                if (isMounted) setIsLoading(false);
            });
            return () => {
                isMounted = false;
            };
        }

        Promise.resolve().then(() => {
            if (isMounted) setIsLoading(true);
        });

        fetchSearchResults(cleanQuery, activeTab, currentPage, PAGE_SIZE, clientContextRef.current)
            .then((res) => {
                if (isMounted) {
                    setSearchData(res);
                    setIsLoading(false);

                    setCategoryCounts((prev) => {
                        if (cleanQuery !== lastQueryForCountsRef.current) {
                            lastQueryForCountsRef.current = cleanQuery;
                            return {
                                totalGames: res.meta.totalGames,
                                totalCommunities: res.meta.totalCommunities,
                                totalUsers: res.meta.totalUsers,
                                totalPosts: res.meta.totalPosts,
                            };
                        }
                        return {
                            totalGames:
                                activeTab === "all" || activeTab === "games"
                                    ? res.meta.totalGames
                                    : prev.totalGames || res.meta.totalGames,
                            totalCommunities:
                                activeTab === "all" || activeTab === "communities"
                                    ? res.meta.totalCommunities
                                    : prev.totalCommunities || res.meta.totalCommunities,
                            totalUsers:
                                activeTab === "all" || activeTab === "users"
                                    ? res.meta.totalUsers
                                    : prev.totalUsers || res.meta.totalUsers,
                            totalPosts:
                                activeTab === "all" || activeTab === "posts"
                                    ? res.meta.totalPosts
                                    : prev.totalPosts || res.meta.totalPosts,
                        };
                    });
                }
            })
            .catch(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [initialQuery, activeTab, currentPage]);

    const handleTabChange = useCallback(
        (type: SearchTabCategory) => {
            const normalized = normalizeTabCategory(type);
            startTransition(() => {
                navigate({
                    to: "/search",
                    search: { q: initialQuery, tab: normalized, type: normalized, page: 1, size: 10 },
                });
            });
        },
        [initialQuery, navigate]
    );

    // Quick tab switching: 1 - 5
    useHotkeys(["1"], () => handleTabChange("all"));
    useHotkeys(["2"], () => handleTabChange("games"));
    useHotkeys(["3"], () => handleTabChange("communities"));
    useHotkeys(["4"], () => handleTabChange("users"));
    useHotkeys(["5"], () => handleTabChange("posts"));

    const handlePageChange = (newPage: number) => {
        if (newPage < 1 || newPage > searchData.pagination.totalPages) return;
        startTransition(() => {
            navigate({
                to: "/search",
                search: { q: initialQuery, tab: activeTab, type: activeTab, page: newPage, size: 10 },
            });
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const toggleFriendStatus = (targetUser: SearchUser) => {
        const isFriend = Boolean(targetUser.isFriend);
        const isPending = Boolean(targetUser.isPending);

        const nextIsFriend = false;
        let nextIsPending = false;

        if (isFriend) {
            unfriendMutation.mutate(targetUser.id);
        } else if (isPending) {
            cancelFriendRequestMutation.mutate(targetUser.id);
        } else {
            nextIsPending = true;
            sendFriendRequestMutation.mutate({ addresseeId: targetUser.id });
        }

        setSearchData((prev) => ({
            ...prev,
            data: {
                ...prev.data,
                users: prev.data.users.map((u) =>
                    u.id === targetUser.id ? { ...u, isFriend: nextIsFriend, isPending: nextIsPending } : u
                ),
            },
        }));

        setUsersList((prev) =>
            prev.map((u) => (u.id === targetUser.id ? { ...u, isFriend: nextIsFriend, isPending: nextIsPending } : u))
        );
    };

    const totalAllCount =
        categoryCounts.totalGames +
        categoryCounts.totalCommunities +
        categoryCounts.totalUsers +
        categoryCounts.totalPosts;

    const tabsList: {
        key: SearchTabCategory;
        label: string;
        count: number;
    }[] = [
        { key: "all", label: t("search.tabAll", { defaultValue: "Tất cả" }), count: totalAllCount || searchData.pagination.total },
        { key: "games", label: t("search.tabGames", { defaultValue: "Game" }), count: categoryCounts.totalGames },
        { key: "communities", label: t("search.tabCommunities", { defaultValue: "Cộng đồng" }), count: categoryCounts.totalCommunities },
        { key: "users", label: t("search.tabUsers", { defaultValue: "Người dùng" }), count: categoryCounts.totalUsers },
        { key: "posts", label: t("search.tabPosts", { defaultValue: "Bài viết" }), count: categoryCounts.totalPosts },
    ];

    const { posts: resPosts, users: resUsers, communities: resCommunities, games: resGames } = searchData.data;

    return (
        <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto py-4 sm:py-6 px-3 sm:px-6">
            {/* Segmented Category Filter Tabs - Pure typography, no icon clutter, no border lines */}
            <div className="flex items-center overflow-x-auto scrollbar-none py-0.5">
                <div className="inline-flex items-center p-1 bg-surface-inner/80 rounded-xl gap-1 shrink-0">
                    {tabsList.map((tab) => {
                        const isActive = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleTabChange(tab.key)}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                                    isActive
                                        ? "bg-surface text-text font-semibold shadow-xs"
                                        : "text-text-muted hover:text-text hover:bg-surface/50"
                                }`}
                            >
                                <span>{tab.label}</span>
                                {tab.count > 0 && (
                                    <span className={`text-[11px] font-mono ${isActive ? "text-text" : "text-text-faint"}`}>
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Header when viewing a specific category tab */}
            {activeTab !== "all" && initialQuery.trim() && !isLoading && (
                <div className="flex items-center justify-between pb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        {tabsList.find((t) => t.key === activeTab)?.label} · {searchData.pagination.total} {t("common.results", { defaultValue: "kết quả" })}
                    </span>
                </div>
            )}

            {/* Loading Indicator - Quiet Skeletons */}
            {isLoading && (
                <div className="flex flex-col gap-6 animate-pulse">
                    <div className="h-3 w-20 bg-surface-inner rounded" />
                    <div className="flex flex-col gap-2">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-14 bg-surface rounded-xl" />
                        ))}
                    </div>
                </div>
            )}

            {/* Results Section */}
            {!isLoading && (
                !initialQuery.trim() ? (
                    <div className="flex flex-col items-center justify-center py-24 px-4 text-center gap-2">
                        <p className="text-sm font-medium text-text">
                            {t("search.emptyPromptTitle", { defaultValue: "Tìm kiếm trên Ludon" })}
                        </p>
                        <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                            {t("search.emptyPromptDesc", {
                                defaultValue: "Sử dụng thanh tìm kiếm phía trên để tìm kiếm game, cộng đồng, bài viết hoặc người dùng.",
                            })}
                        </p>
                    </div>
                ) : searchData.pagination.total === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 px-4 text-center gap-2">
                        <p className="text-sm font-medium text-text">
                            {t("search.noResultsTitle", { defaultValue: "Không tìm thấy kết quả phù hợp" })}
                        </p>
                        <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                            {t("search.noResultsDesc", {
                                defaultValue: "Thử tìm kiếm bằng từ khóa khác hoặc kiểm tra lại lỗi chính tả.",
                            })}
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-10">
                        {(activeTab === "all" || activeTab === "games") && (
                            <SearchGamesSection
                                games={resGames}
                                followedSlugs={followedSlugs}
                                showViewAll={activeTab === "all" && categoryCounts.totalGames > 5}
                                totalGames={categoryCounts.totalGames}
                                onViewAll={() => handleTabChange("games")}
                                onOpenGame={(slug) => navigate({ to: `/game/${slug}` })}
                                onToggleFollow={toggleFollowGame}
                                t={t}
                            />
                        )}

                        {(activeTab === "all" || activeTab === "communities") && (
                            <SearchCommunitiesSection
                                communities={resCommunities}
                                showViewAll={activeTab === "all" && categoryCounts.totalCommunities > 4}
                                totalCommunities={categoryCounts.totalCommunities}
                                onViewAll={() => handleTabChange("communities")}
                                onOpenCommunity={(communityId) =>
                                    navigate({ to: "/community/$communityId", params: { communityId } })
                                }
                                onToggleJoin={(id) => {
                                    if (!requireVerifiedEmail("tham gia cộng đồng")) return;
                                    toggleJoinCommunity(id);
                                }}
                                t={t}
                            />
                        )}

                        {(activeTab === "all" || activeTab === "users") && (
                            <SearchUsersSection
                                users={resUsers}
                                showViewAll={activeTab === "all" && categoryCounts.totalUsers > 4}
                                totalUsers={categoryCounts.totalUsers}
                                onViewAll={() => handleTabChange("users")}
                                onOpenProfile={(profileParam) =>
                                    navigate({ to: "/profile/$userId", params: { userId: profileParam } })
                                }
                                onToggleFriend={toggleFriendStatus}
                                t={t}
                            />
                        )}

                        {(activeTab === "all" || activeTab === "posts") && (
                            <SearchPostsSection
                                posts={resPosts}
                                showViewAll={activeTab === "all" && categoryCounts.totalPosts > 3}
                                totalPosts={categoryCounts.totalPosts}
                                onViewAll={() => handleTabChange("posts")}
                                onOpenPost={(postId) => navigate({ to: `/post/${postId}` })}
                                t={t}
                            />
                        )}

                        {/* Pagination Bar (Only for specific category tabs) */}
                        {activeTab !== "all" && searchData.pagination.totalPages > 1 && (
                            <Pagination
                                currentPage={searchData.pagination.page}
                                totalPages={searchData.pagination.totalPages}
                                onPageChange={handlePageChange}
                                totalItems={searchData.pagination.total}
                                itemsPerPage={PAGE_SIZE}
                            />
                        )}
                    </div>
                )
            )}
        </div>
    );
};
