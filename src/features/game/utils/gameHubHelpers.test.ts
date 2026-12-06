import { describe, expect, it } from "vitest";
import type { LibraryGameDto } from "@/shared/api/types";
import type { GameData } from "../types";
import {
    buildGameAliases,
    buildLibraryGameDto,
    computeLibrarySummary,
    createLibraryOwnershipIndex,
    extractGamesList,
    filterAndSortLibraryGames,
    filterCatalogGames,
    filterRelatedGamePosts,
    findMatchingCommunityForGame,
    isGameOwnedInIndex,
    isLibraryGameOwned,
    isValidPositiveAppid,
    resolveLeftBarShortcutGames,
    resolveLibraryGameArtwork,
    resolveLibraryGameCommunityId,
    resolveLibraryGameSlug,
    resolveSlugsToGames,
} from "./gameHubHelpers";

const sampleCatalog: GameData[] = [
    {
        slug: "counter-strike-2",
        appid: 730,
        name: "Counter-Strike 2",
        communityId: "comm-cs2",
        headerImage: "https://cdn.example.com/730/header.jpg",
        screenshots: [],
        genres: ["Action", "FPS"],
    },
    {
        slug: "elden-ring",
        appid: 1245620,
        name: "ELDEN RING",
        screenshots: [],
        genres: ["RPG"],
    },
];

const sampleLibrary: LibraryGameDto[] = [
    {
        id: "lib-1",
        userId: "user-1",
        gameAppid: "730",
        name: "Counter-Strike 2",
        hours: 420,
        achievements: 1,
        totalAchievements: 1,
        rank: "Premier 18k",
    },
    {
        id: "lib-2",
        userId: "user-1",
        gameAppid: "1245620",
        name: "ELDEN RING",
        hours: 85,
        achievements: 30,
        totalAchievements: 42,
        rank: "NG+2",
    },
    {
        id: "lib-3",
        userId: "user-1",
        name: "Indie Backlog",
        hours: 0,
        achievements: 0,
        totalAchievements: 20,
    },
];

describe("gameHubHelpers", () => {
    it("extractGamesList supports array, { data }, and { items } shapes", () => {
        expect(extractGamesList([{ name: "A" }])).toHaveLength(1);
        expect(extractGamesList({ data: [{ name: "B" }, { name: "C" }], total: 2 })).toHaveLength(2);
        expect(extractGamesList({ items: [{ name: "D" }] })).toHaveLength(1);
        expect(extractGamesList(null)).toEqual([]);
        expect(extractGamesList({})).toEqual([]);
    });

    it("resolveLibraryGameSlug resolves from catalog appid, fallback appid, or slugified name", () => {
        expect(resolveLibraryGameSlug(sampleLibrary[0], sampleCatalog)).toBe("counter-strike-2");
        expect(resolveLibraryGameSlug({ gameAppid: "1091500", name: "Cyberpunk 2077" }, sampleCatalog)).toBe("1091500");
        expect(resolveLibraryGameSlug({ name: "Hollow Knight: Silksong" }, sampleCatalog)).toBe("hollow-knight-silksong");
    });

    it("resolveLibraryGameArtwork upgrades small steam thumbnails or missing logo using catalog/Steam header", () => {
        expect(
            resolveLibraryGameArtwork(
                { gameAppid: "730", logo: "https://cdn.cloudflare.steamstatic.com/steam/apps/730/capsule_sm_120.jpg" },
                sampleCatalog
            )
        ).toBe("https://cdn.example.com/730/header.jpg");

        expect(
            resolveLibraryGameArtwork(
                { gameAppid: "1091500", logo: "" },
                sampleCatalog
            )
        ).toBe("https://cdn.akamai.steamstatic.com/steam/apps/1091500/header.jpg");

        expect(
            resolveLibraryGameArtwork(
                { logo: "https://custom.img/cover.png" },
                sampleCatalog
            )
        ).toBe("https://custom.img/cover.png");
    });

    it("isLibraryGameOwned matches by appid or case-insensitive name", () => {
        expect(isLibraryGameOwned({ appid: 730, name: "CS2", slug: "cs2" }, sampleLibrary)?.id).toBe("lib-1");
        expect(isLibraryGameOwned({ name: "indie backlog", slug: "indie-backlog" }, sampleLibrary)?.id).toBe("lib-3");
        expect(isLibraryGameOwned({ appid: 999999, name: "Unknown", slug: "unknown" }, sampleLibrary)).toBeUndefined();
    });

    it("filterAndSortLibraryGames filters by search, status, community and sorts properly", () => {
        expect(
            filterAndSortLibraryGames(sampleLibrary, {
                search: "premier",
                filter: "all",
                sort: "hours_desc",
                catalogGames: sampleCatalog,
            }).map((g) => g.id)
        ).toEqual(["lib-1"]);

        expect(
            filterAndSortLibraryGames(sampleLibrary, {
                search: "",
                filter: "unplayed",
                sort: "hours_desc",
                catalogGames: sampleCatalog,
            }).map((g) => g.id)
        ).toEqual(["lib-3"]);

        expect(
            filterAndSortLibraryGames(sampleLibrary, {
                search: "",
                filter: "completed",
                sort: "hours_desc",
                catalogGames: sampleCatalog,
            }).map((g) => g.id)
        ).toEqual(["lib-1"]);

        expect(
            filterAndSortLibraryGames(sampleLibrary, {
                search: "",
                filter: "has_community",
                sort: "hours_desc",
                catalogGames: sampleCatalog,
            }).map((g) => g.id)
        ).toEqual(["lib-1"]);

        expect(
            filterAndSortLibraryGames(sampleLibrary, {
                search: "",
                filter: "all",
                sort: "name_asc",
                catalogGames: sampleCatalog,
            }).map((g) => g.id)
        ).toEqual(["lib-1", "lib-2", "lib-3"]);
    });

    it("computeLibrarySummary aggregates total games, hours, completed count, and achievements", () => {
        expect(computeLibrarySummary(sampleLibrary)).toEqual({
            totalGames: 3,
            totalHours: 505,
            completedCount: 1,
            totalAchievementsUnlocked: 31,
        });
    });

    it("filterCatalogGames filters by search, pinned, followed, and community", () => {
        expect(
            filterCatalogGames(sampleCatalog, {
                search: "elden",
                filter: "all",
                sort: "default",
                followedSlugs: [],
                quickAccessSlugs: [],
            }).map((g) => g.slug)
        ).toEqual(["elden-ring"]);

        expect(
            filterCatalogGames(sampleCatalog, {
                search: "",
                filter: "pinned",
                sort: "default",
                followedSlugs: [],
                quickAccessSlugs: ["counter-strike-2"],
            }).map((g) => g.slug)
        ).toEqual(["counter-strike-2"]);

        expect(
            filterCatalogGames(sampleCatalog, {
                search: "",
                filter: "has_community",
                sort: "name_asc",
                followedSlugs: [],
                quickAccessSlugs: [],
            }).map((g) => g.slug)
        ).toEqual(["counter-strike-2"]);
    });

    it("prefers backend game relation for slug and communityId even when catalog is empty", () => {
        const entryWithRelation: LibraryGameDto = {
            id: "lib-rel-1",
            userId: "user-1",
            gameAppid: "1091500",
            name: "Cyberpunk 2077",
            game: {
                appid: 1091500,
                slug: "cyberpunk-2077",
                communityId: "comm-cp77",
            },
        };

        expect(resolveLibraryGameSlug(entryWithRelation, [])).toBe("cyberpunk-2077");
        expect(resolveLibraryGameCommunityId(entryWithRelation, [])).toBe("comm-cp77");
    });

    it("resolveLeftBarShortcutGames resolves from server catalog, library entries, or slug fallback (max 4)", () => {
        const resolved = resolveLeftBarShortcutGames(
            ["730", "1245620", "indie-backlog", "hades-ii", "extra-5"],
            sampleCatalog,
            sampleLibrary
        );

        expect(resolved.map((g) => g.slug)).toEqual([
            "counter-strike-2",
            "elden-ring",
            "indie-backlog",
            "hades-ii",
        ]);
        expect(resolved[2].name).toBe("Indie Backlog");
        expect(resolved[3].name).toBe("Hades Ii");
    });

    it("buildLibraryGameDto extracts appid, name, and best artwork cleanly", () => {
        expect(buildLibraryGameDto(sampleCatalog[0])).toEqual({
            name: "Counter-Strike 2",
            hours: 0,
            gameAppid: "730",
            logo: "https://cdn.example.com/730/header.jpg",
        });

        expect(buildLibraryGameDto({ slug: "custom", name: "Custom Indie", screenshots: [] }, 999)).toEqual({
            name: "Custom Indie",
            hours: 0,
            gameAppid: "999",
        });
    });

    it("createLibraryOwnershipIndex & isGameOwnedInIndex match appid, name, or slug in O(1)", () => {
        const index = createLibraryOwnershipIndex(sampleLibrary);
        expect(isGameOwnedInIndex(sampleCatalog[0], index)).toBe(true);
        expect(isGameOwnedInIndex({ slug: "indie-backlog", name: "Indie Backlog", appid: undefined }, index)).toBe(true);
        expect(isGameOwnedInIndex({ slug: "hollow-knight", name: "Hollow Knight", appid: 367520 }, index)).toBe(false);
    });

    it("resolveSlugsToGames resolves unlimited followed games using catalog + library without capping at 4", () => {
        const resolved = resolveSlugsToGames(
            ["730", "1245620", "indie-backlog", "hades-ii", "valorant"],
            sampleCatalog,
            sampleLibrary
        );
        expect(resolved).toHaveLength(5);
        expect(resolved[1].name).toBe("ELDEN RING");
        expect(resolved[2].name).toBe("Indie Backlog");
    });

    it("resolveLibraryGameArtwork skips Steam CDN fallback for known non-Steam appids like 999901", () => {
        expect(
            resolveLibraryGameArtwork({ gameAppid: "999901", name: "Valorant", logo: null }, [])
        ).toBeUndefined();
    });

    it("isValidPositiveAppid rejects 0, negative, floats, and INT4 overflow", () => {
        expect(isValidPositiveAppid(730)).toBe(true);
        expect(isValidPositiveAppid(0)).toBe(false);
        expect(isValidPositiveAppid(-1)).toBe(false);
        expect(isValidPositiveAppid(1.5)).toBe(false);
        expect(isValidPositiveAppid(9_999_999_999)).toBe(false);
        expect(isValidPositiveAppid(undefined)).toBe(false);
    });

    it("buildGameAliases collects slug, numeric appid, and static aliases so unfollowing never traps", () => {
        const aliases = buildGameAliases("730", "counter-strike-2", 730);
        expect(aliases).toContain("730");
        expect(aliases).toContain("counter-strike-2");
        expect(aliases).toContain("cs2");
    });

    it("findMatchingCommunityForGame matches exact id/slug/name and avoids substring collisions", () => {
        const communities = [
            { id: "c-hades2", name: "Hades II", slug: "hades-ii", logo: "", backdrop: "", category: "", description: "", members: 100, onlineNow: 5, tags: [], joined: false },
            { id: "c-hades1", name: "Hades", slug: "hades", logo: "", backdrop: "", category: "", description: "", members: 50, onlineNow: 2, tags: [], joined: false },
        ];
        const hades2 = findMatchingCommunityForGame(communities, { slug: "hades-ii", name: "Hades II" }, "hades-ii");
        expect(hades2?.id).toBe("c-hades2");

        const hades = findMatchingCommunityForGame(communities, { slug: "hades", name: "Hades" }, "hades");
        expect(hades?.id).toBe("c-hades1");

        const nonexistent = findMatchingCommunityForGame(communities, { slug: "ha", name: "Ha" }, "ha");
        expect(nonexistent).toBeNull();
    });

    it("filterRelatedGamePosts prevents empty-tag or substring leakage across games", () => {
        const posts = [
            { id: "1", author: "A", title: "P1", content: "", likes: 0, comments: 0, gameTag: "Hades II", communityId: "c-hades2", tags: [] },
            { id: "2", author: "B", title: "P2", content: "", likes: 0, comments: 0, gameTag: "Hades", communityId: "c-hades1", tags: [] },
            { id: "3", author: "C", title: "P3", content: "", likes: 0, comments: 0, gameTag: "Elden Ring", tags: [] },
        ] as never[];

        const hadesPosts = filterRelatedGamePosts(posts, { name: "Hades", tag: "Hades", slug: "hades" }, "c-hades1");
        expect(hadesPosts.map((p) => p.id)).toEqual(["2"]);

        const emptyGamePosts = filterRelatedGamePosts(posts, { name: "", tag: "", slug: "" }, undefined);
        expect(emptyGamePosts).toEqual([]);
    });
});
