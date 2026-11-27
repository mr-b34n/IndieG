import { useMemo, useState } from "react";
import {
    useFriendsQuery,
    useIncomingFriendRequestsQuery,
    useOutgoingFriendRequestsQuery,
    useBlockedUsersQuery,
    useSendFriendRequestMutation,
    useAcceptFriendRequestMutation,
    useCancelFriendRequestMutation,
    useUnfriendMutation,
    useBlockUserMutation,
    useUnblockUserMutation,
} from "@/shared/api/useQueries";
import type { FriendEntry, FriendRequest } from "../types";
import { extractFriendEntry, extractFriendRequest } from "../utils";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (val?: string | null): val is string => Boolean(val && UUID_REGEX.test(val));

interface UseProfileFriendshipsParams {
    isLoggedIn: boolean;
    currentUserId?: string;
    isOwnProfile: boolean;
    isFriendsTabActive: boolean;
    rawTargetUserId?: string;
    targetUserHandle: string;
    targetUserName: string;
    triggerToast: (isSuccess?: boolean, customMsg?: string) => void;
}

export function useProfileFriendships({
    isLoggedIn,
    currentUserId,
    isOwnProfile,
    isFriendsTabActive,
    rawTargetUserId,
    targetUserHandle,
    targetUserName,
    triggerToast,
}: UseProfileFriendshipsParams) {
    const shouldFetchFriends = isLoggedIn && (!isOwnProfile || isFriendsTabActive);
    const { data: rawFriends = [], isLoading: isFriendsLoading } = useFriendsQuery(shouldFetchFriends);
    const { data: rawIncomingRequests = [], isLoading: isIncomingLoading } = useIncomingFriendRequestsQuery(shouldFetchFriends);
    const { data: rawOutgoingRequests = [], isLoading: isOutgoingLoading } = useOutgoingFriendRequestsQuery(shouldFetchFriends);
    const { data: rawBlockedUsers = [], isLoading: isBlockedLoading } = useBlockedUsersQuery(shouldFetchFriends);

    const sendFriendRequestMutation = useSendFriendRequestMutation();
    const acceptFriendRequestMutation = useAcceptFriendRequestMutation();
    const cancelFriendRequestMutation = useCancelFriendRequestMutation();
    const unfriendMutation = useUnfriendMutation();
    const blockUserMutation = useBlockUserMutation();
    const unblockUserMutation = useUnblockUserMutation();

    const friendsList = useMemo<FriendEntry[]>(() => {
        if (!Array.isArray(rawFriends)) return [];
        return rawFriends
            .map((item) => extractFriendEntry(item, currentUserId))
            .filter((f): f is FriendEntry => f !== null);
    }, [rawFriends, currentUserId]);

    const friendRequestsList = useMemo<FriendRequest[]>(() => {
        const raw = Array.isArray(rawIncomingRequests)
            ? rawIncomingRequests
            : rawIncomingRequests && typeof rawIncomingRequests === "object"
              ? (rawIncomingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).items ||
                (rawIncomingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).data ||
                (rawIncomingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).requests ||
                []
              : [];
        return raw.map((item) => extractFriendRequest(item)).filter((r): r is FriendRequest => r !== null);
    }, [rawIncomingRequests]);

    const outgoingRequestsList = useMemo<FriendRequest[]>(() => {
        const raw = Array.isArray(rawOutgoingRequests)
            ? rawOutgoingRequests
            : rawOutgoingRequests && typeof rawOutgoingRequests === "object"
              ? (rawOutgoingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).items ||
                (rawOutgoingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).data ||
                (rawOutgoingRequests as unknown as { items?: unknown[]; data?: unknown[]; requests?: unknown[] }).requests ||
                []
              : [];
        return raw.map((item) => extractFriendRequest(item)).filter((r): r is FriendRequest => r !== null);
    }, [rawOutgoingRequests]);

    const blockedUsersList = useMemo<FriendEntry[]>(() => {
        if (!Array.isArray(rawBlockedUsers)) return [];
        return rawBlockedUsers
            .map((item) => extractFriendEntry(item, currentUserId))
            .filter((b): b is FriendEntry => b !== null);
    }, [rawBlockedUsers, currentUserId]);

    const targetUserId = isUuid(rawTargetUserId) ? rawTargetUserId : "";

    const currentFriendEntry = useMemo(() => {
        if (isOwnProfile) return null;
        return (
            friendsList.find((f) => {
                if (targetUserId && (f.userId === targetUserId || f.id === targetUserId)) return true;
                if (f.handle && targetUserHandle && f.handle.replace(/^@/, "").toLowerCase() === targetUserHandle) return true;
                if (f.name && f.name.toLowerCase() === targetUserName) return true;
                return false;
            }) || null
        );
    }, [isOwnProfile, friendsList, targetUserId, targetUserHandle, targetUserName]);

    const outgoingRequestEntry = useMemo(() => {
        if (isOwnProfile) return null;
        return (
            outgoingRequestsList.find((r) => {
                if (targetUserId && (r.userId === targetUserId || r.addresseeId === targetUserId || r.id === targetUserId)) return true;
                if (r.handle && targetUserHandle && r.handle.replace(/^@/, "").toLowerCase() === targetUserHandle) return true;
                if (r.username && targetUserHandle && r.username.toLowerCase() === targetUserHandle) return true;
                if (r.name && r.name.toLowerCase() === targetUserName) return true;
                return false;
            }) || null
        );
    }, [isOwnProfile, outgoingRequestsList, targetUserId, targetUserHandle, targetUserName]);

    const incomingRequestEntry = useMemo(() => {
        if (isOwnProfile) return null;
        return (
            friendRequestsList.find((r) => {
                if (targetUserId && (r.userId === targetUserId || r.requesterId === targetUserId || r.id === targetUserId)) return true;
                if (r.handle && targetUserHandle && r.handle.replace(/^@/, "").toLowerCase() === targetUserHandle) return true;
                if (r.username && targetUserHandle && r.username.toLowerCase() === targetUserHandle) return true;
                if (r.name && r.name.toLowerCase() === targetUserName) return true;
                return false;
            }) || null
        );
    }, [isOwnProfile, friendRequestsList, targetUserId, targetUserHandle, targetUserName]);

    const blockedEntry = useMemo(() => {
        if (isOwnProfile) return null;
        return (
            blockedUsersList.find((b) => {
                if (targetUserId && (b.userId === targetUserId || b.id === targetUserId)) return true;
                if (b.handle && targetUserHandle && b.handle.replace(/^@/, "").toLowerCase() === targetUserHandle) return true;
                if (b.name && b.name.toLowerCase() === targetUserName) return true;
                return false;
            }) || null
        );
    }, [isOwnProfile, blockedUsersList, targetUserId, targetUserHandle, targetUserName]);

    const [localPendingSent, setLocalPendingSent] = useState(false);

    const isFriendActionLoading =
        sendFriendRequestMutation.isPending ||
        acceptFriendRequestMutation.isPending ||
        cancelFriendRequestMutation.isPending ||
        unfriendMutation.isPending ||
        blockUserMutation.isPending ||
        unblockUserMutation.isPending;

    const handleAddFriend = async (friendTarget?: FriendEntry | string) => {
        const rawTarget =
            typeof friendTarget === "object"
                ? friendTarget.userId || friendTarget.id
                : targetUserId || (typeof friendTarget === "string" ? friendTarget : "");
        const targetId = isUuid(rawTarget) ? rawTarget : "";
        if (!targetId) return;
        setLocalPendingSent(true);
        try {
            await sendFriendRequestMutation.mutateAsync({ addresseeId: targetId });
            triggerToast();
        } catch (e) {
            setLocalPendingSent(false);
            console.error("Failed to send friend request:", e);
        }
    };

    const handleUnfriend = async (friendTarget?: FriendEntry | string) => {
        let rawFriendshipId =
            typeof friendTarget === "object" ? friendTarget.friendshipId || friendTarget.id : undefined;
        if (!rawFriendshipId && currentFriendEntry) {
            rawFriendshipId = currentFriendEntry.friendshipId || currentFriendEntry.id;
        }
        if (!rawFriendshipId && typeof friendTarget === "string") {
            rawFriendshipId = friendTarget;
        }
        const friendshipId = isUuid(rawFriendshipId) ? rawFriendshipId : "";
        if (!friendshipId) return;
        try {
            await unfriendMutation.mutateAsync(friendshipId);
            triggerToast();
        } catch (e) {
            console.error("Failed to unfriend:", e);
        }
    };

    const handleAcceptRequest = async (req?: FriendRequest) => {
        const reqId = req?.id || incomingRequestEntry?.id;
        if (!reqId || !isUuid(reqId)) return;
        try {
            await acceptFriendRequestMutation.mutateAsync(reqId);
            triggerToast();
        } catch (e) {
            console.error("Failed to accept friend request:", e);
        }
    };

    const handleDeclineRequest = async (id?: string) => {
        const reqId = id || incomingRequestEntry?.id;
        if (!reqId || !isUuid(reqId)) return;
        try {
            await cancelFriendRequestMutation.mutateAsync(reqId);
            triggerToast();
        } catch (e) {
            console.error("Failed to decline friend request:", e);
        }
    };

    const handleCancelOutgoingRequest = async (id?: string) => {
        const reqId = id || outgoingRequestEntry?.id;
        setLocalPendingSent(false);
        if (!reqId || !isUuid(reqId)) return;
        try {
            await cancelFriendRequestMutation.mutateAsync(reqId);
            triggerToast();
        } catch (e) {
            console.error("Failed to cancel friend request:", e);
        }
    };

    const handleBlockFriend = async (userTarget?: FriendEntry | string) => {
        const rawBlock =
            typeof userTarget === "object"
                ? userTarget.userId || userTarget.id
                : targetUserId || (typeof userTarget === "string" ? userTarget : "");
        const blockId = isUuid(rawBlock) ? rawBlock : "";
        if (!blockId) return;
        try {
            await blockUserMutation.mutateAsync(blockId);
            triggerToast();
        } catch (e) {
            console.error("Failed to block user:", e);
        }
    };

    const handleUnblockUser = async (userTarget?: FriendEntry | string) => {
        const rawUnblock =
            typeof userTarget === "object"
                ? userTarget.friendshipId || userTarget.id
                : blockedEntry?.friendshipId || blockedEntry?.id || (typeof userTarget === "string" ? userTarget : "");
        const unblockId = isUuid(rawUnblock) ? rawUnblock : "";
        if (!unblockId) return;
        try {
            await unblockUserMutation.mutateAsync(unblockId);
            triggerToast();
        } catch (e) {
            console.error("Failed to unblock user:", e);
        }
    };

    return {
        friendsList,
        friendRequestsList,
        outgoingRequestsList,
        blockedUsersList,
        isFriendsLoading,
        isIncomingLoading,
        isOutgoingLoading,
        isBlockedLoading,
        isFriend: !!currentFriendEntry,
        isPendingOutgoing: !!outgoingRequestEntry || localPendingSent,
        isPendingIncoming: !!incomingRequestEntry,
        isBlocked: !!blockedEntry,
        isFriendActionLoading,
        handleAddFriend,
        handleUnfriend,
        handleAcceptRequest,
        handleDeclineRequest,
        handleCancelOutgoingRequest,
        handleBlockFriend,
        handleUnblockUser,
    };
}
