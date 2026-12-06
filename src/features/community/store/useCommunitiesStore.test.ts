import { describe, expect, it, beforeEach, vi } from "vitest";
import { communityMembersApi } from "@/shared/api";
import { useCommunitiesStore } from "./useCommunitiesStore";
import type { CommunityData } from "../types";

const makeCommunity = (overrides: Partial<CommunityData> = {}): CommunityData => ({
    id: "comm-1",
    name: "Elden Ring Hub",
    slug: "elden-ring",
    logo: "",
    backdrop: "",
    category: "RPG",
    description: "Soulsborne community",
    members: 10,
    membersCount: 10,
    onlineNow: 2,
    tags: ["rpg"],
    joined: false,
    ...overrides,
});

describe("useCommunitiesStore.toggleJoin", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        useCommunitiesStore.setState({
            communities: [makeCommunity()],
            joinedCommunityIds: [],
            isLoading: false,
            error: null,
        });
    });

    it("awaits join API and returns true on success", async () => {
        const joinSpy = vi
            .spyOn(communityMembersApi, "join")
            .mockResolvedValue({ joined: true });

        const ok = await useCommunitiesStore.getState().toggleJoin("comm-1");

        expect(ok).toBe(true);
        expect(joinSpy).toHaveBeenCalledWith("comm-1");
        const state = useCommunitiesStore.getState();
        expect(state.communities[0].joined).toBe(true);
        expect(state.communities[0].members).toBe(11);
        expect(state.joinedCommunityIds).toContain("comm-1");
    });

    it("rolls back optimistic state and returns false when join API fails", async () => {
        vi.spyOn(communityMembersApi, "join").mockRejectedValue(new Error("Network error"));

        const ok = await useCommunitiesStore.getState().toggleJoin("comm-1");

        expect(ok).toBe(false);
        const state = useCommunitiesStore.getState();
        expect(state.communities[0].joined).toBe(false);
        expect(state.communities[0].members).toBe(10);
        expect(state.joinedCommunityIds).toEqual([]);
    });

    it("rolls back optimistic state and returns false when leave API fails", async () => {
        useCommunitiesStore.setState({
            communities: [makeCommunity({ joined: true, members: 11, membersCount: 11 })],
            joinedCommunityIds: ["comm-1"],
        });
        vi.spyOn(communityMembersApi, "leave").mockRejectedValue(new Error("Server error"));

        const ok = await useCommunitiesStore.getState().toggleJoin("comm-1");

        expect(ok).toBe(false);
        const state = useCommunitiesStore.getState();
        expect(state.communities[0].joined).toBe(true);
        expect(state.communities[0].members).toBe(11);
        expect(state.joinedCommunityIds).toEqual(["comm-1"]);
    });
});
