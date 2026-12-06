import { create } from "zustand";
import type { DirectMessageDto } from "@/shared/api/types";

interface DmReadEvent {
    conversationId: string;
    readerId: string;
    readAt: string;
}

interface MessagesStoreState {
    onlineUserIds: Record<string, boolean>;
    typingByConversation: Record<string, string | null>;
    unreadCount: number;
    activeConversationId: string | null;
    lastIncomingMessage: DirectMessageDto | null;
    lastReadEvent: DmReadEvent | null;
    reconnectTick: number;
    setUserOnline: (userId: string, online: boolean) => void;
    mergeOnlineUsers: (queriedIds: string[], onlineIds: string[]) => void;
    setPeerTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
    setUnreadCount: (count: number) => void;
    incrementUnread: () => void;
    decrementUnread: (by?: number) => void;
    setActiveConversationId: (id: string | null) => void;
    pushIncomingMessage: (msg: DirectMessageDto, currentUserId?: string) => void;
    pushReadEvent: (ev: DmReadEvent) => void;
    bumpReconnectTick: () => void;
    reset: () => void;
}

export const useMessagesStore = create<MessagesStoreState>((set, get) => ({
    onlineUserIds: {},
    typingByConversation: {},
    unreadCount: 0,
    activeConversationId: null,
    lastIncomingMessage: null,
    lastReadEvent: null,
    reconnectTick: 0,

    setUserOnline: (userId, online) => {
        if (!userId) return;
        set((state) => ({
            onlineUserIds: {
                ...state.onlineUserIds,
                [userId]: online,
            },
        }));
    },

    mergeOnlineUsers: (queriedIds, onlineIds) => {
        const onlineSet = new Set(onlineIds);
        set((state) => {
            const next = { ...state.onlineUserIds };
            for (const id of queriedIds) {
                if (id) next[id] = onlineSet.has(id);
            }
            for (const id of onlineIds) {
                if (id) next[id] = true;
            }
            return { onlineUserIds: next };
        });
    },

    setPeerTyping: (conversationId, userId, isTyping) => {
        if (!conversationId || !userId) return;
        set((state) => {
            if (isTyping) {
                if (state.typingByConversation[conversationId] === userId) return state;
                return {
                    typingByConversation: {
                        ...state.typingByConversation,
                        [conversationId]: userId,
                    },
                };
            }
            if (state.typingByConversation[conversationId] !== userId) return state;
            return {
                typingByConversation: {
                    ...state.typingByConversation,
                    [conversationId]: null,
                },
            };
        });
    },

    setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),

    incrementUnread: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),

    decrementUnread: (by = 1) =>
        set((state) => ({ unreadCount: Math.max(0, state.unreadCount - by) })),

    setActiveConversationId: (id) => set({ activeConversationId: id }),

    pushIncomingMessage: (msg, currentUserId) => {
        const isIncoming = currentUserId ? msg.senderId !== currentUserId : true;
        const isTabHidden =
            typeof document !== "undefined" && document.visibilityState === "hidden";
        const isViewingConv =
            get().activeConversationId === msg.conversationId && !isTabHidden;
        set((state) => {
            const shouldClearTyping =
                state.typingByConversation[msg.conversationId] === msg.senderId;
            return {
                lastIncomingMessage: msg,
                unreadCount:
                    isIncoming && !isViewingConv ? state.unreadCount + 1 : state.unreadCount,
                typingByConversation: shouldClearTyping
                    ? { ...state.typingByConversation, [msg.conversationId]: null }
                    : state.typingByConversation,
            };
        });
    },

    pushReadEvent: (ev) => set({ lastReadEvent: ev }),

    bumpReconnectTick: () => set((state) => ({ reconnectTick: state.reconnectTick + 1 })),

    reset: () =>
        set({
            onlineUserIds: {},
            typingByConversation: {},
            unreadCount: 0,
            activeConversationId: null,
            lastIncomingMessage: null,
            lastReadEvent: null,
            reconnectTick: 0,
        }),
}));
