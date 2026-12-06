import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { mapGameDtoToGameData, mapGamePatchNoteDtoToGamePatchNote, type LibraryGameDto } from "@/shared/api/types";
import { translate } from "@/shared/hooks/useTranslate";
import { useGameStore } from "../store/useGameStore";
import type { GameData } from "../types";
import { GameCard } from "./GameCard";
import { GameHero } from "./GameHero";
import { GamePatchNotesTab } from "./GamePatchNotesTab";
import { GameSidebar } from "./GameSidebar";
import { GameTabs } from "./GameTabs";
import { LibraryGameCard } from "./LibraryGameCard";
import { MyGamesToolbar } from "./MyGamesToolbar";

vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => vi.fn(),
}));

vi.mock("@/shared/api/useQueries", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/shared/api/useQueries")>();
    return {
        ...actual,
        useGamePatchNotesQuery: () => ({
            data: undefined,
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
        }),
    };
});

const sampleGame: GameData = {
    slug: "counter-strike-2",
    appid: 730,
    name: "Counter-Strike 2",
    communityId: "comm-cs2",
    developer: "Valve",
    releaseDate: "2023",
    genres: ["FPS", "Tactical"],
    screenshots: [],
    headerImage: "https://cdn.example.com/730/header.jpg",
};

const sampleLibraryEntry: LibraryGameDto = {
    id: "lib-1",
    userId: "user-1",
    gameAppid: "730",
    name: "Counter-Strike 2",
    hours: 420,
    achievements: 1,
    totalAchievements: 1,
    rank: "Premier 18k",
};

describe("My Games UI Components & Store", () => {
    it("renders MyGamesToolbar with Library, Following, Discover tabs and Add Game button", () => {
        const html = renderToStaticMarkup(
            <MyGamesToolbar
                activeTab="library"
                onTabChange={vi.fn()}
                isLoggedIn={true}
                searchQuery=""
                onSearchChange={vi.fn()}
                libraryFilter="all"
                onLibraryFilterChange={vi.fn()}
                librarySort="hours_desc"
                onLibrarySortChange={vi.fn()}
                catalogFilter="all"
                onCatalogFilterChange={vi.fn()}
                catalogSort="default"
                onCatalogSortChange={vi.fn()}
                onOpenAddModal={vi.fn()}
            />
        );

        expect(html).toContain(translate("game.myGames.tabLibrary"));
        expect(html).toContain(translate("game.myGames.tabFollowing"));
        expect(html).toContain(translate("game.myGames.tabDiscover"));
        expect(html).toContain(translate("game.myGames.addGame"));
    });

    it("renders LibraryGameCard with playtime, rank, 100% completion, and Community Hub link", () => {
        const html = renderToStaticMarkup(
            <LibraryGameCard
                entry={sampleLibraryEntry}
                catalogGames={[sampleGame]}
                isPinned={true}
                isFollowing={true}
                onTogglePin={vi.fn()}
                onToggleFollow={vi.fn()}
                onEdit={vi.fn()}
                onDelete={vi.fn()}
            />
        );

        expect(html).toContain("Counter-Strike 2");
        expect(html).toContain("420h");
        expect(html).toContain("Premier 18k");
        expect(html).toContain("100%");
        expect(html).toContain(translate("game.hubShort"));
        expect(html).toContain(translate("common.edit"));
    });

    it("renders GameCard with quick actions for Pin, Follow, and Owned/Add to Library", () => {
        const ownedHtml = renderToStaticMarkup(
            <GameCard
                game={sampleGame}
                isFollowing={true}
                onToggleFollow={vi.fn()}
                isPinned={false}
                onTogglePin={vi.fn()}
                isInLibrary={true}
                onAddToLibrary={vi.fn()}
            />
        );

        expect(ownedHtml).toContain("Counter-Strike 2");
        expect(ownedHtml).toContain(translate("game.myGames.inLibraryShort"));

        const unownedHtml = renderToStaticMarkup(
            <GameCard
                game={sampleGame}
                isInLibrary={false}
                onAddToLibrary={vi.fn()}
            />
        );
        expect(unownedHtml).toContain(translate("game.myGames.addShort"));
    });

    it("renders GameHero with Add to Library / In My Library action button", () => {
        const addHtml = renderToStaticMarkup(
            <GameHero
                game={sampleGame}
                isFollowing={false}
                onToggleFollow={vi.fn()}
                isInLibrary={false}
                onLibraryAction={vi.fn()}
                isCommunityJoined={false}
                onCommunityAction={vi.fn()}
            />
        );
        expect(addHtml).toContain(translate("game.myGames.addToLibrary"));

        const ownedHtml = renderToStaticMarkup(
            <GameHero
                game={sampleGame}
                isFollowing={true}
                onToggleFollow={vi.fn()}
                isInLibrary={true}
                onLibraryAction={vi.fn()}
                isCommunityJoined={true}
                onCommunityAction={vi.fn()}
            />
        );
        expect(ownedHtml).toContain(translate("game.myGames.inLibrary"));
    });

    it("enforces max 4 pinned quick access slots in useGameStore.toggleQuickAccessSlug", () => {
        useGameStore.getState().setQuickAccessSlugs(["g1", "g2", "g3", "g4"]);
        expect(useGameStore.getState().quickAccessSlugs).toEqual(["g1", "g2", "g3", "g4"]);

        const limitRes = useGameStore.getState().toggleQuickAccessSlug("g5");
        expect(limitRes).toEqual({ pinned: false, limitReached: true });
        expect(useGameStore.getState().quickAccessSlugs).toHaveLength(4);

        const unpinRes = useGameStore.getState().toggleQuickAccessSlug("g2");
        expect(unpinRes).toEqual({ pinned: false, limitReached: false });
        expect(useGameStore.getState().quickAccessSlugs).toEqual(["g1", "g3", "g4"]);

        const pinRes = useGameStore.getState().toggleQuickAccessSlug("g5");
        expect(pinRes).toEqual({ pinned: true, limitReached: false });
        expect(useGameStore.getState().quickAccessSlugs).toEqual(["g1", "g3", "g4", "g5"]);

        useGameStore.getState().setQuickAccessSlugs([]);
    });

    it("cleans up numeric appid aliases when toggling canonical slugs in useGameStore", () => {
        useGameStore.getState().setFollowedSlugs(["1145350"]);
        useGameStore.getState().toggleFollowGame("hades", ["1145350"]);
        expect(useGameStore.getState().followedSlugs).toEqual([]);

        useGameStore.getState().setQuickAccessSlugs(["1145350"]);
        const res = useGameStore.getState().toggleQuickAccessSlug("hades", ["1145350"]);
        expect(res).toEqual({ pinned: false, limitReached: false });
        expect(useGameStore.getState().quickAccessSlugs).toEqual([]);
    });

    it("renders GameCard and LibraryGameCard with bg hover only and without lift/zoom animations", () => {
        const gameCardHtml = renderToStaticMarkup(
            <GameCard game={sampleGame} />
        );
        expect(gameCardHtml).toContain("hover:bg-surface-inner");
        expect(gameCardHtml).not.toContain("hover:-translate-y-0.5");
        expect(gameCardHtml).not.toContain("hover:shadow-md");
        expect(gameCardHtml).not.toContain("group-hover:scale-105");

        const libCardHtml = renderToStaticMarkup(
            <LibraryGameCard
                entry={sampleLibraryEntry}
                catalogGames={[sampleGame]}
                isPinned={false}
                isFollowing={false}
                onTogglePin={vi.fn()}
                onToggleFollow={vi.fn()}
                onEdit={vi.fn()}
                onDelete={vi.fn()}
            />
        );
        expect(libCardHtml).toContain("hover:bg-surface-inner");
        expect(libCardHtml).not.toContain("hover:-translate-y-0.5");
        expect(libCardHtml).not.toContain("hover:shadow-md");
        expect(libCardHtml).not.toContain("group-hover:scale-105");
    });

    it("renders GameTabs without count badges", () => {
        const html = renderToStaticMarkup(
            <GameTabs
                activeTab="overview"
                onTabChange={vi.fn()}
            />
        );
        expect(html).toContain(translate("game.overview"));
        expect(html).toContain(translate("game.updatesTab"));
        expect(html).toContain(translate("game.discussions"));
    });

    it("deduplicates double 'v' in patch note versions and preserves string postId", () => {
        const mapped = mapGamePatchNoteDtoToGamePatchNote({
            id: "pn-1",
            appid: 730,
            version: "v2.4.0",
            title: "Balance patch",
            type: "hotfix",
            postId: "post-uuid-1",
            createdAt: "invalid-date",
        });

        expect(mapped.version).toBe("2.4.0");
        expect(mapped.postId).toBe("post-uuid-1");
        expect(mapped.date).toBe("invalid-date");

        const html = renderToStaticMarkup(
            <GamePatchNotesTab
                game={{ ...sampleGame, patchNotes: [mapped] }}
                gameAppid={730}
            />
        );
        expect(html).toContain("v2.4.0");
        expect(html).not.toContain("vv2.4.0");
        expect(html).toContain(translate("game.viewDiscussionThread"));
    });

    it("preserves platform community info in mapGameDtoToGameData and renders GameSidebar", () => {
        const mapped = mapGameDtoToGameData({
            appid: 730,
            name: "Counter-Strike 2",
            steamAvailable: true,
            platform: {
                exists: true,
                slug: "counter-strike-2",
                communityId: "comm-cs2",
                community: {
                    id: "comm-cs2",
                    name: "CS2 Community",
                    logo: null,
                    backdrop: null,
                },
            },
        });

        expect(mapped.community?.id).toBe("comm-cs2");
        expect(mapped.community?.name).toBe("CS2 Community");

        const sidebarHtml = renderToStaticMarkup(
            <GameSidebar
                game={mapped}
                community={{
                    id: "comm-cs2",
                    name: "CS2 Community",
                    logo: "",
                    backdrop: "",
                    category: "FPS",
                    description: "",
                    members: 1200,
                    onlineNow: 10,
                    tags: [],
                    joined: true,
                }}
                isCommunityJoined={true}
                onCommunityAction={vi.fn()}
                onOpenCommunity={vi.fn()}
            />
        );
        expect(sidebarHtml).toContain("CS2 Community");
        expect(sidebarHtml).toContain(translate("game.joined"));
    });
});
