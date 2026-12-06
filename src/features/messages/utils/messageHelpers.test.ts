import { describe, it, expect } from "vitest";
import type { ConversationDto, DirectMessageDto, FriendshipDto } from "@/shared/api/types";
import {
    groupMessagesForDisplay,
    filterConversations,
    extractQuickStartFriends,
    prependUniqueMessages,
    appendUniqueMessage,
    getPeerFallbackGradient,
    getMessengerBubbleRadius,
    getLastSeenOutgoingMessageId,
} from "./messageHelpers";

const makeMsg = (overrides: Partial<DirectMessageDto> = {}): DirectMessageDto => ({
    id: "m1",
    conversationId: "c1",
    senderId: "u1",
    recipientId: "u2",
    content: "Hello",
    readAt: null,
    createdAt: "2026-11-28T10:00:00.000Z",
    ...overrides,
});

const makeConv = (overrides: Partial<ConversationDto> = {}): ConversationDto => ({
    id: "c1",
    lastMessageAt: "2026-11-28T10:00:00.000Z",
    createdAt: "2026-11-28T09:00:00.000Z",
    peer: {
        id: "u2",
        username: "cozy_gamer",
        name: "Linh Tran",
        avatarUrl: null,
    },
    isOnline: false,
    lastMessage: makeMsg({ content: "Tối nay Valorant không?" }),
    unreadCount: 0,
    ...overrides,
});

describe("messageHelpers", () => {
    describe("groupMessagesForDisplay", () => {
        it("groups consecutive messages from the same sender within 5 minutes and assigns first/middle/last positions", () => {
            const now = new Date("2026-11-28T12:00:00.000Z");
            const items = groupMessagesForDisplay(
                [
                    makeMsg({ id: "m1", senderId: "u2", createdAt: "2026-11-28T10:00:00.000Z" }),
                    makeMsg({ id: "m2", senderId: "u2", createdAt: "2026-11-28T10:02:00.000Z" }),
                    makeMsg({ id: "m3", senderId: "u2", createdAt: "2026-11-28T10:04:00.000Z" }),
                ],
                now
            );

            expect(items).toHaveLength(4);
            expect(items[0]).toEqual(expect.objectContaining({ type: "date", label: "Today" }));

            const msgItems = items.filter((i) => i.type === "message");
            expect(msgItems.map((m) => m.position)).toEqual(["first", "middle", "last"]);
            expect(msgItems.map((m) => m.showTime)).toEqual([false, false, true]);
            expect(msgItems.map((m) => m.showAvatar)).toEqual([false, false, true]);
        });

        it("breaks groups when time gap exceeds 5 minutes or sender changes", () => {
            const now = new Date("2026-11-28T12:00:00.000Z");
            const items = groupMessagesForDisplay(
                [
                    makeMsg({ id: "m1", senderId: "u2", createdAt: "2026-11-28T10:00:00.000Z" }),
                    makeMsg({ id: "m2", senderId: "u2", createdAt: "2026-11-28T10:10:00.000Z" }),
                    makeMsg({ id: "m3", senderId: "u1", createdAt: "2026-11-28T10:11:00.000Z" }),
                ],
                now
            );

            const msgItems = items.filter((i) => i.type === "message");
            expect(msgItems.map((m) => m.position)).toEqual(["single", "single", "single"]);
            expect(msgItems.map((m) => m.showTime)).toEqual([true, true, true]);
        });

        it("inserts a new date separator and resets grouping when crossing midnight even within 2 minutes", () => {
            const now = new Date("2026-11-28T12:00:00");
            const items = groupMessagesForDisplay(
                [
                    makeMsg({
                        id: "m1",
                        senderId: "u2",
                        createdAt: new Date("2026-11-27T23:59:00").toISOString(),
                    }),
                    makeMsg({
                        id: "m2",
                        senderId: "u2",
                        createdAt: new Date("2026-11-28T00:01:00").toISOString(),
                    }),
                ],
                now
            );

            expect(items).toHaveLength(4);
            expect(items[0]).toEqual(expect.objectContaining({ type: "date", label: "Yesterday" }));
            expect(items[1]).toEqual(expect.objectContaining({ type: "message", position: "single" }));
            expect(items[2]).toEqual(expect.objectContaining({ type: "date", label: "Today" }));
            expect(items[3]).toEqual(expect.objectContaining({ type: "message", position: "single" }));
        });
    });

    describe("filterConversations", () => {
        it("filters by unread, online (respecting realtime onlineUserIds override), and keyword", () => {
            const c1 = makeConv({
                id: "c1",
                peer: { id: "u2", username: "cozy_gamer", name: "Linh Tran", avatarUrl: null },
                isOnline: false,
                unreadCount: 2,
            });
            const c2 = makeConv({
                id: "c2",
                peer: { id: "u3", username: "tactical_beast", name: "Bao Hoang", avatarUrl: null },
                isOnline: true,
                unreadCount: 0,
                lastMessage: makeMsg({ id: "m2", content: "GG WP!" }),
            });

            expect(filterConversations([c1, c2], "unread", "", {}).map((c) => c.id)).toEqual(["c1"]);
            expect(filterConversations([c1, c2], "online", "", { u2: true, u3: false }).map((c) => c.id)).toEqual([
                "c1",
            ]);
            expect(filterConversations([c1, c2], "all", "@tactical", {}).map((c) => c.id)).toEqual(["c2"]);
            expect(filterConversations([c1, c2], "all", "gg wp", {}).map((c) => c.id)).toEqual(["c2"]);
        });
    });

    describe("extractQuickStartFriends", () => {
        it("extracts peer profiles, deduplicates, excludes self, and sorts online friends first", () => {
            const friends: FriendshipDto[] = [
                {
                    id: "f1",
                    requesterId: "me",
                    addresseeId: "u2",
                    addressee: { id: "u2", username: "offline_pal", name: "An Offline" },
                },
                {
                    id: "f2",
                    requesterId: "u3",
                    addresseeId: "me",
                    requester: { id: "u3", username: "online_pal", name: "Binh Online", avatarUrl: "https://a/b.png" },
                },
                {
                    id: "f3",
                    friend: { id: "u3", username: "online_pal", name: "Binh Online" },
                },
            ];

            const result = extractQuickStartFriends(friends, "me", { u2: false, u3: true });
            expect(result).toHaveLength(2);
            expect(result[0]).toEqual({
                id: "u3",
                username: "online_pal",
                name: "Binh Online",
                avatarUrl: "https://a/b.png",
                isOnline: true,
            });
            expect(result[1].id).toBe("u2");
            expect(result[1].isOnline).toBe(false);
        });
    });

    describe("message list deduplication", () => {
        it("prepends older messages without duplicates", () => {
            const existing = [makeMsg({ id: "m2" }), makeMsg({ id: "m3" })];
            const older = [makeMsg({ id: "m1" }), makeMsg({ id: "m2" })];
            expect(prependUniqueMessages(existing, older).map((m) => m.id)).toEqual(["m1", "m2", "m3"]);
        });

        it("appends incoming message only if id does not already exist", () => {
            const existing = [makeMsg({ id: "m1" })];
            expect(appendUniqueMessage(existing, makeMsg({ id: "m1" })).map((m) => m.id)).toEqual(["m1"]);
            expect(appendUniqueMessage(existing, makeMsg({ id: "m2" })).map((m) => m.id)).toEqual(["m1", "m2"]);
        });
    });

    describe("getPeerFallbackGradient", () => {
        it("returns deterministic Tailwind gradient classes", () => {
            const g1 = getPeerFallbackGradient("cozy_gamer");
            const g2 = getPeerFallbackGradient("cozy_gamer");
            expect(g1).toBe(g2);
            expect(g1).toContain("from-");
        });
    });

    describe("Messenger bubble logic", () => {
        it("computes Messenger corner radii for outgoing and incoming positions", () => {
            expect(getMessengerBubbleRadius(true, "single")).toBe("rounded-[20px]");
            expect(getMessengerBubbleRadius(true, "first")).toBe("rounded-[20px] rounded-br-[4px]");
            expect(getMessengerBubbleRadius(true, "middle")).toBe("rounded-[20px] rounded-r-[4px]");
            expect(getMessengerBubbleRadius(true, "last")).toBe("rounded-[20px] rounded-tr-[4px]");

            expect(getMessengerBubbleRadius(false, "single")).toBe("rounded-[20px]");
            expect(getMessengerBubbleRadius(false, "first")).toBe("rounded-[20px] rounded-bl-[4px]");
            expect(getMessengerBubbleRadius(false, "middle")).toBe("rounded-[20px] rounded-l-[4px]");
            expect(getMessengerBubbleRadius(false, "last")).toBe("rounded-[20px] rounded-tl-[4px]");
        });

        it("does not merge squad_invite messages into adjacent text bubble clusters", () => {
            const now = new Date("2026-11-28T12:00:00.000Z");
            const items = groupMessagesForDisplay(
                [
                    makeMsg({ id: "m1", senderId: "u1", createdAt: "2026-11-28T10:00:00.000Z" }),
                    makeMsg({
                        id: "m2",
                        senderId: "u1",
                        messageType: "squad_invite",
                        squadId: "sq-1",
                        createdAt: "2026-11-28T10:00:30.000Z",
                    }),
                    makeMsg({ id: "m3", senderId: "u1", createdAt: "2026-11-28T10:01:00.000Z" }),
                ],
                now
            );

            const msgItems = items.filter((i) => i.type === "message");
            expect(msgItems.map((m) => m.position)).toEqual(["single", "single", "single"]);
        });

        it("inserts a time separator when same-day messages are more than 15 minutes apart", () => {
            const now = new Date("2026-11-28T12:00:00.000Z");
            const items = groupMessagesForDisplay(
                [
                    makeMsg({ id: "m1", senderId: "u2", createdAt: "2026-11-28T10:00:00.000Z" }),
                    makeMsg({ id: "m2", senderId: "u2", createdAt: "2026-11-28T10:25:00.000Z" }),
                ],
                now
            );

            expect(items.filter((i) => i.type === "date")).toHaveLength(2);
        });

        it("finds the last seen outgoing message id for Messenger seen avatar placement", () => {
            const msgs = [
                makeMsg({ id: "m1", senderId: "u1", readAt: "2026-11-28T10:01:00.000Z" }),
                makeMsg({ id: "m2", senderId: "u1", readAt: "2026-11-28T10:02:00.000Z" }),
                makeMsg({ id: "m3", senderId: "u2", readAt: "2026-11-28T10:03:00.000Z" }),
                makeMsg({ id: "m4", senderId: "u1", readAt: null }),
            ];

            expect(getLastSeenOutgoingMessageId(msgs, "u1")).toBe("m2");
            expect(getLastSeenOutgoingMessageId([makeMsg({ id: "m4", senderId: "u1", readAt: null })], "u1")).toBeNull();
        });
    });
});
