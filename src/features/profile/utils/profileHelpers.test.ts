import { describe, it, expect } from "vitest";
import {
    getProfileCoverGradient,
    getStatusDotClass,
    buildProfileStats,
    getDisplayNameError,
} from "./profileHelpers";

describe("profileHelpers", () => {
    describe("getProfileCoverGradient", () => {
        it("returns a deterministic gradient class for the same seed", () => {
            const first = getProfileCoverGradient("PlayerOne");
            const second = getProfileCoverGradient("  playerone ");
            expect(first).toBe(second);
            expect(first).toContain("from-");
        });

        it("handles empty or nullish seed gracefully", () => {
            expect(getProfileCoverGradient("")).toBe(getProfileCoverGradient(undefined));
            expect(getProfileCoverGradient(null)).toContain("from-");
        });
    });

    describe("getStatusDotClass", () => {
        it("maps statuses to unified semantic tokens", () => {
            expect(getStatusDotClass("online")).toBe("bg-success-500");
            expect(getStatusDotClass("in-game")).toBe("bg-primary");
            expect(getStatusDotClass("offline")).toBe("bg-text-faint");
            expect(getStatusDotClass(undefined)).toBe("bg-text-faint");
        });
    });

    describe("buildProfileStats", () => {
        it("builds 4 quick stats clamped to non-negative values", () => {
            const stats = buildProfileStats({
                postsCount: 12,
                friendsCount: -3,
                gamesCount: 5,
                communitiesCount: 2,
            });
            expect(stats.map((s) => s.id)).toEqual(["posts", "friends", "games", "communities"]);
            expect(stats.map((s) => s.value)).toEqual([12, 0, 5, 2]);
        });
    });

    describe("getDisplayNameError", () => {
        it("validates display name length and ASCII alphanumeric/space characters", () => {
            expect(getDisplayNameError("Pro Gamer 99")).toBeNull();
            expect(getDisplayNameError("   ")).toBe("empty");
            expect(getDisplayNameError("An")).toBe("too_short");
            expect(getDisplayNameError("A".repeat(31))).toBe("too_long");
            expect(getDisplayNameError("Nguyễn An")).toBe("invalid_chars");
            expect(getDisplayNameError("Kuro_VN")).toBe("invalid_chars");
        });
    });
});
