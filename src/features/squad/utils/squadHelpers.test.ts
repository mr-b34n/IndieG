import { describe, it, expect } from "vitest";
import type { SquadDto } from "@/shared/api/types";
import {
    SQUAD_THEME_PALETTES,
    resolveSquadGameVisual,
    extractGameRailItems,
    mapGameSummaryToRailItems,
    buildSlotTelemetry,
    hasAlphanumericText,
    filterSquadsClientSide,
    countActiveSecondaryFilters,
    toGameSlug,
    encodeSquadVoiceMeta,
    parseSquadVoiceMeta,
    normalizeDiscordInviteUrl,
    isValidDiscordInviteInput,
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
    it("exposes between 6 and 8 curated color palettes", () => {
        expect(SQUAD_THEME_PALETTES.length).toBeGreaterThanOrEqual(6);
        expect(SQUAD_THEME_PALETTES.length).toBeLessThanOrEqual(8);
    });

    it("toGameSlug normalizes game names and Vietnamese diacritics cleanly", () => {
        expect(toGameSlug("  Counter-Strike 2!  ")).toBe("counter-strike-2");
        expect(toGameSlug("Valorant")).toBe("valorant");
        expect(toGameSlug("Liên Minh Huyền Thoại")).toBe("lien-minh-huyen-thoai");
        expect(toGameSlug("Đấu Trường Chân Lý")).toBe("dau-truong-chan-ly");
    });

    it("resolveSquadGameVisual honors explicit themeColor and falls back deterministically by game", () => {
        const picked = resolveSquadGameVisual("Valorant", "valorant", "rose");
        expect(picked.id).toBe("rose");

        const fallbackA = resolveSquadGameVisual("Valorant", "valorant", null);
        const fallbackB = resolveSquadGameVisual("Valorant", "valorant", undefined);
        expect(fallbackA.id).toBe(fallbackB.id);
        expect(fallbackA.gradientClass.length).toBeGreaterThan(0);
    });

    it("extractGameRailItems groups games case-insensitively and sorts by count descending", () => {
        const squads = [
            makeSquad({ id: "1", gameName: "Valorant", gameSlug: "valorant" }),
            makeSquad({ id: "2", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2" }),
            makeSquad({ id: "3", gameName: "counter-strike 2", gameSlug: "counter-strike-2" }),
            makeSquad({ id: "4", gameName: "Elden Ring", gameSlug: null }),
            makeSquad({ id: "5", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2" }),
        ];

        const items = extractGameRailItems(squads);
        expect(items).toHaveLength(3);
        expect(items[0]).toMatchObject({
            label: "Counter-Strike 2",
            count: 3,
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

    it("filterSquadsClientSide filters by game, status, region, voiceChannel, and search query", () => {
        const squads = [
            makeSquad({ id: "1", gameName: "Valorant", gameSlug: "valorant", region: "VN", status: "open", title: "Leo Gold vui ve" }),
            makeSquad({ id: "2", gameName: "Counter-Strike 2", gameSlug: "counter-strike-2", region: "SEA", status: "full", title: "Premier 15k" }),
            makeSquad({ id: "3", gameName: "Valorant", gameSlug: "valorant", region: "SEA", status: "open", title: "Unrated chill" }),
        ];

        expect(filterSquadsClientSide(squads, { game: "valorant" }).map((s) => s.id)).toEqual(["1", "3"]);
        expect(filterSquadsClientSide(squads, { region: "VN" }).map((s) => s.id)).toEqual(["1"]);
        expect(filterSquadsClientSide(squads, { status: "full" }).map((s) => s.id)).toEqual(["2"]);
        expect(filterSquadsClientSide(squads, { query: "chill" }).map((s) => s.id)).toEqual(["3"]);

        const taggedSquads = [
            makeSquad({ id: "t1", gameName: "Valorant", title: "Leo rank", description: "[voice:discord]" }),
            makeSquad({ id: "t2", gameName: "Raft", title: "Xay be", description: "[voice:game] Choi chill" }),
        ];
        expect(filterSquadsClientSide(taggedSquads, { query: "voice" })).toEqual([]);
        expect(filterSquadsClientSide(taggedSquads, { query: "discord" })).toEqual([]);
        expect(filterSquadsClientSide(taggedSquads, { query: "chill" }).map((s) => s.id)).toEqual(["t2"]);
    });

    it("countActiveSecondaryFilters counts non-default status, region, and voice filters", () => {
        expect(countActiveSecondaryFilters({ status: "", region: "ALL", voiceChannel: "" })).toBe(0);
        expect(countActiveSecondaryFilters({ status: "open", region: "ALL", voiceChannel: "" })).toBe(1);
        expect(countActiveSecondaryFilters({ status: "open", region: "SEA", voiceChannel: "discord" })).toBe(3);
    });

    it("prefers dedicated voiceChannel column over legacy description markers and filters by voice", () => {
        expect(parseSquadVoiceMeta(true, null, undefined, "discord").channel).toBe("discord");
        expect(parseSquadVoiceMeta(true, null, undefined, "game").channel).toBe("game");
        expect(parseSquadVoiceMeta(false, "[voice:discord]", undefined, "none").channel).toBeNull();

        const voiceSquads = [
            makeSquad({ id: "v1", micRequired: false, voiceChannel: "none", description: null }),
            makeSquad({ id: "v2", micRequired: true, voiceChannel: "game", description: null }),
            makeSquad({ id: "v3", micRequired: true, voiceChannel: "discord", description: null }),
        ];
        expect(filterSquadsClientSide(voiceSquads, { voiceChannel: "none" }).map((s) => s.id)).toEqual(["v1"]);
        expect(filterSquadsClientSide(voiceSquads, { voiceChannel: "game" }).map((s) => s.id)).toEqual(["v2"]);
        expect(filterSquadsClientSide(voiceSquads, { voiceChannel: "discord" }).map((s) => s.id)).toEqual(["v3"]);
    });

    it("encodes and parses No / In-game / Discord voice metadata cleanly without leaking markers", () => {
        expect(encodeSquadVoiceMeta("none")).toBeUndefined();
        expect(encodeSquadVoiceMeta("game")).toBe("[voice:game]");
        expect(encodeSquadVoiceMeta("discord")).toBe("[voice:discord]");

        expect(parseSquadVoiceMeta(true, "[voice:discord]")).toMatchObject({
            channel: "discord",
            cleanDescription: null,
        });
        expect(parseSquadVoiceMeta(true, "[voice:game] Choi vui ve")).toMatchObject({
            channel: "game",
            cleanDescription: "Choi vui ve",
        });
        expect(parseSquadVoiceMeta(true, "Legacy note")).toMatchObject({
            channel: "any",
            cleanDescription: "Legacy note",
        });
        expect(parseSquadVoiceMeta(false, "[voice:discord]")).toEqual({
            channel: null,
            label: null,
            cleanDescription: null,
        });
    });

    it("strictly validates and normalizes Discord invite domains", () => {
        expect(normalizeDiscordInviteUrl("https://discord.gg/valorantvietnam")).toBe(
            "https://discord.gg/valorantvietnam"
        );
        expect(normalizeDiscordInviteUrl("discord.gg/valorantvietnam")).toBe(
            "https://discord.gg/valorantvietnam"
        );
        expect(normalizeDiscordInviteUrl("https://discord.com/invite/valorantvietnam")).toBe(
            "https://discord.com/invite/valorantvietnam"
        );
        expect(normalizeDiscordInviteUrl("https://discord.com/channels/123456/789012")).toBe(
            "https://discord.com/channels/123456/789012"
        );

        expect(normalizeDiscordInviteUrl("https://evil-discord.gg/valorantvietnam")).toBeNull();
        expect(normalizeDiscordInviteUrl("https://discord.gg.attacker.com/valorantvietnam")).toBeNull();
        expect(normalizeDiscordInviteUrl("https://discord.com/login")).toBeNull();
        expect(normalizeDiscordInviteUrl("javascript:alert(1)")).toBeNull();

        expect(isValidDiscordInviteInput("")).toBe(true);
        expect(isValidDiscordInviteInput("https://discord.gg/valorantvietnam")).toBe(true);
        expect(isValidDiscordInviteInput("https://example.com/invite")).toBe(false);
    });

    it("maps server game summaries into rail items using theme colors", () => {
        const items = mapGameSummaryToRailItems([
            {
                key: "valorant",
                label: "Valorant",
                gameQuery: "valorant",
                count: 6,
                themeColor: "rose",
            },
        ]);

        expect(items).toEqual([
            {
                key: "valorant",
                label: "Valorant",
                gameQuery: "valorant",
                count: 6,
                accentClass: "bg-rose-400",
            },
        ]);
    });

    it("rejects symbol-only game/title names and keeps non-Latin slugs non-empty", () => {
        expect(hasAlphanumericText("🎮🎮🎮")).toBe(false);
        expect(hasAlphanumericText("---")).toBe(false);
        expect(hasAlphanumericText("Đấu Trường Chân Lý")).toBe(true);
        expect(toGameSlug("Counter-Strike 2")).toBe("counter-strike-2");
        expect(toGameSlug("原神")).toBe("原神");
    });
});
