import { describe, it, expect } from "vitest";
import type { SquadDto } from "@/shared/api/types";
import {
    buildGameCatalogMap,
    resolveSquadGameVisual,
    extractGameRailItems,
    buildSlotTelemetry,
    filterSquadsClientSide,
    countActiveSecondaryFilters,
    toGameSlug,
    type GameCatalogEntry,
} from "./squadHelpers";

function makeSquad(overrides: Partial<SquadDto> = {}): SquadDto {
    return {
        id: "sq-1",
        leaderId: "u-1",
        leader: {
            id: "u-1",
            username: "leader1",
            name: "Leader One",
            avatarUrl: null,
        },
        gameSlug: "counter-strike-2",
        gameName: "Counter-Strike 2",
        title: "Leo Premier 15k+ vui ve",
        description: "Co Discord",
        region: "SEA",
        rankRequirement: "15k+",
        micRequired: true,
        maxMembers: 5,
        memberCount: 3,
        status: "open",
        isJoined: false,
        isLeader: false,
        members: [],
        createdAt: "2026-11-27T10:00:00.000Z",
        updatedAt: "2026-11-27T10:00:00.000Z",
        ...overrides,
    };
}

describe("squadHelpers", () => {
    const catalog: GameCatalogEntry[] = [
        {
            slug: "counter-strike-2",
            name: "Counter-Strike 2",
            artworkUrl: "https://cdn.example.com/cs2-banner.jpg",
            logoUrl: "https://cdn.example.com/cs2-logo.jpg",
        },
        {
            slug: "elden-ring",
            name: "Elden Ring",
            artworkUrl: "https://cdn.example.com/er-banner.jpg",
        },
    ];

    it("toGameSlug normalizes game names cleanly", () => {
        expect(toGameSlug("  Counter-Strike 2!  ")).toBe("counter-strike-2");
        expect(toGameSlug("Valorant")).toBe("valorant");
    });

    it("buildGameCatalogMap indexes by both slug and normalized name", () => {
        const map = buildGameCatalogMap(catalog);
        expect(map.get("counter-strike-2")?.artworkUrl).toBe("https://cdn.example.com/cs2-banner.jpg");
        expect(map.get("elden ring")?.slug).toBe("elden-ring");
    });

    it("resolveSquadGameVisual matches catalog artwork by slug or name and falls back deterministically", () => {
        const map = buildGameCatalogMap(catalog);
        const matchedBySlug = resolveSquadGameVisual("CS2", "counter-strike-2", map);
        expect(matchedBySlug.artworkUrl).toBe("https://cdn.example.com/cs2-banner.jpg");

        const matchedByName = resolveSquadGameVisual("Elden Ring", null, map);
        expect(matchedByName.artworkUrl).toBe("https://cdn.example.com/er-banner.jpg");

        const customA = resolveSquadGameVisual("Valorant", "valorant", map);
        const customB = resolveSquadGameVisual("Valorant", "valorant", map);
        expect(customA.artworkUrl).toBeNull();
        expect(customA.gradientClass).toBe(customB.gradientClass);
        expect(customA.gradientClass.length).toBeGreaterThan(0);
    });

    it("extractGameRailItems groups games case-insensitively and sorts by count descending", () => {
        const map = buildGameCatalogMap(catalog);
        const squads = [
            makeSquad({ id: "1", gameName: "Valorant", gameSlug: "valorant" }),
            makeSquad({ id: "2", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2" }),
            makeSquad({ id: "3", gameName: "counter-strike 2", gameSlug: "counter-strike-2" }),
            makeSquad({ id: "4", gameName: "Elden Ring", gameSlug: null }),
            makeSquad({ id: "5", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2" }),
        ];

        const items = extractGameRailItems(squads, map);
        expect(items).toHaveLength(3);
        expect(items[0]).toMatchObject({
            label: "Counter-Strike 2",
            count: 3,
            artworkUrl: "https://cdn.example.com/cs2-banner.jpg",
        });
        expect(items[1].count).toBe(1);
    });

    it("buildSlotTelemetry uses pips for <= 8 slots and bar for > 8 slots with safe clamping", () => {
        expect(buildSlotTelemetry(3, 5, "open")).toEqual({
            mode: "pips",
            filled: 3,
            total: 5,
            fillPercent: 60,
            isFull: false,
            isClosed: false,
        });

        expect(buildSlotTelemetry(12, 10, "full")).toEqual({
            mode: "bar",
            filled: 10,
            total: 10,
            fillPercent: 100,
            isFull: true,
            isClosed: false,
        });

        expect(buildSlotTelemetry(1, 4, "closed").isClosed).toBe(true);
    });

    it("filterSquadsClientSide filters by game, status, region, and search query", () => {
        const squads = [
            makeSquad({ id: "1", gameName: "Valorant", gameSlug: "valorant", region: "VN", status: "open", title: "Leo Gold vui ve" }),
            makeSquad({ id: "2", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2", region: "SEA", status: "full", title: "Premier 15k" }),
            makeSquad({ id: "3", gameName: "Valorant", gameSlug: "valorant", region: "SEA", status: "open", title: "Unrated chill" }),
        ];

        expect(filterSquadsClientSide(squads, { game: "valorant" }).map((s) => s.id)).toEqual(["1", "3"]);
        expect(filterSquadsClientSide(squads, { region: "VN" }).map((s) => s.id)).toEqual(["1"]);
        expect(filterSquadsClientSide(squads, { status: "full" }).map((s) => s.id)).toEqual(["2"]);
        expect(filterSquadsClientSide(squads, { query: "chill" }).map((s) => s.id)).toEqual(["3"]);
    });

    it("countActiveSecondaryFilters counts non-default status and region filters", () => {
        expect(countActiveSecondaryFilters({ status: "", region: "ALL" })).toBe(0);
        expect(countActiveSecondaryFilters({ status: "open", region: "ALL" })).toBe(1);
        expect(countActiveSecondaryFilters({ status: "open", region: "SEA" })).toBe(2);
    });
});
