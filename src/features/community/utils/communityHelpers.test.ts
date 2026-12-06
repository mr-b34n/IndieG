import { describe, expect, it } from "vitest";
import {
    formatCommunityTags,
    isCommunityJoinedMatch,
    parseCommunityRules,
    parseEventDateBadge,
} from "./communityHelpers";

describe("communityHelpers", () => {
    describe("formatCommunityTags", () => {
        it("cleans hashtags, splits comma-separated tags, and removes indie", () => {
            expect(formatCommunityTags(["#RPG, Indie", "souls-like", "#indie"])).toEqual([
                "RPG",
                "souls-like",
            ]);
        });

        it("falls back to non-indie category when tags are empty", () => {
            expect(formatCommunityTags([], "Action RPG")).toEqual(["actionrpg"]);
            expect(formatCommunityTags([], "Indie")).toEqual([]);
        });
    });

    describe("isCommunityJoinedMatch", () => {
        it("matches by joined flag, id, or slug case-insensitively", () => {
            expect(isCommunityJoinedMatch({ id: "1", joined: true }, [])).toBe(true);
            expect(isCommunityJoinedMatch({ id: "ABC" }, ["abc"])).toBe(true);
            expect(isCommunityJoinedMatch({ id: "1", slug: "Elden-Ring" }, ["elden-ring"])).toBe(true);
            expect(isCommunityJoinedMatch({ id: "1", slug: "cs2" }, ["other"])).toBe(false);
        });
    });

    describe("parseCommunityRules", () => {
        it("parses JSON string of rule objects", () => {
            const raw = JSON.stringify([
                { id: "r1", title: "Be kind", description: "No toxicity" },
                { title: "No spam", desc: "Keep feed clean" },
            ]);
            expect(parseCommunityRules(raw)).toEqual([
                { id: "r1", title: "Be kind", description: "No toxicity" },
                { id: "rule-2", title: "No spam", description: "Keep feed clean" },
            ]);
        });

        it("parses plain multiline string fallback", () => {
            expect(parseCommunityRules("Rule one\nRule two")).toEqual([
                { id: "rule-1", title: "Rule one", description: "" },
                { id: "rule-2", title: "Rule two", description: "" },
            ]);
        });

        it("returns null for empty or invalid input", () => {
            expect(parseCommunityRules(undefined)).toBeNull();
            expect(parseCommunityRules("   ")).toBeNull();
            expect(parseCommunityRules("[]")).toBeNull();
        });
    });

    describe("parseEventDateBadge", () => {
        it("extracts month and day from ISO or slash dates without defaulting to 20", () => {
            expect(parseEventDateBadge("2026-12-05")).toEqual({ top: "12", bottom: "05" });
            expect(parseEventDateBadge("05/12/2026")).toEqual({ top: "12", bottom: "05" });
            expect(parseEventDateBadge("Dec 08")).toEqual({ top: "Dec", bottom: "08" });
            expect(parseEventDateBadge("Upcoming")).toEqual({ top: "Upcoming", bottom: "—" });
        });
    });
});
