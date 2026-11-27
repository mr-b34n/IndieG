import React, { useMemo, useState } from "react";
import {
    useGuestbookCommentsQuery,
    useCreateGuestbookCommentMutation,
    useDeleteGuestbookCommentMutation,
    useLibraryGamesQuery,
    useCreateLibraryGameMutation,
    useDeleteLibraryGameMutation,
} from "@/shared/api/useQueries";
import { DEFAULT_GAME_LOGO } from "@/shared/constants/images";
import type { TranslateFn } from "@/shared/hooks/useTranslate";
import type { GuestbookComment, LibraryGame } from "../types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (val?: string | null): val is string => Boolean(val && UUID_REGEX.test(val));

interface UseProfileGuestbookAndLibraryParams {
    rawTargetProfileId?: string;
    currentUserId?: string;
    isOwnProfile: boolean;
    isLoggedIn: boolean;
    isGuestbookTabActive: boolean;
    isGamesOrOverviewTab: boolean;
    language: string;
    t: TranslateFn;
    triggerToast: (isSuccess?: boolean, customMsg?: string) => void;
}

export function useProfileGuestbookAndLibrary({
    rawTargetProfileId,
    currentUserId,
    isOwnProfile,
    isLoggedIn,
    isGuestbookTabActive,
    isGamesOrOverviewTab,
    language,
    t,
    triggerToast,
}: UseProfileGuestbookAndLibraryParams) {
    const targetProfileId = isUuid(rawTargetProfileId) ? rawTargetProfileId : "";

    // Guestbook
    const { data: rawGuestbookComments = [], isLoading: isGuestbookLoading } = useGuestbookCommentsQuery(
        targetProfileId,
        Boolean(targetProfileId) && isGuestbookTabActive
    );
    const createGuestbookMutation = useCreateGuestbookCommentMutation();
    const deleteGuestbookMutation = useDeleteGuestbookCommentMutation();

    const [likedCommentsMap, setLikedCommentsMap] = useState<Record<string, boolean>>({});
    const [newCommentText, setNewCommentText] = useState("");

    const displayedGuestbookComments = useMemo<GuestbookComment[]>(() => {
        if (!Array.isArray(rawGuestbookComments)) return [];
        return rawGuestbookComments.map((c) => {
            const authorName = c.author?.name || c.author?.username || c.authorName || c.authorUsername || "Gamer";
            const authorAvatar = c.author?.avatarUrl || c.author?.avatar_url || c.author?.avatar || c.authorAvatar || "";
            const isLiked = !!likedCommentsMap[c.id];
            const canDelete =
                isOwnProfile || (!!currentUserId && (c.authorId === currentUserId || c.author?.id === currentUserId));

            return {
                id: c.id,
                author: authorName,
                avatar: authorAvatar,
                date: c.createdAt
                    ? new Date(c.createdAt).toLocaleDateString(language === "vi" ? "vi-VN" : "en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                      })
                    : t("feed.justNow", { defaultValue: "Vừa xong" }),
                content: c.content,
                likes: (c.likes || 0) + (isLiked ? 1 : 0),
                isLiked,
                authorId: c.authorId || c.author?.id,
                canDelete,
            };
        });
    }, [rawGuestbookComments, likedCommentsMap, isOwnProfile, currentUserId, language, t]);

    const handleAddGuestbook = async (e: React.FormEvent) => {
        e.preventDefault();
        const commentContent = newCommentText.trim();
        if (!commentContent) return;
        if (!targetProfileId) {
            triggerToast(false, t("profile.notFoundTitle", { defaultValue: "Không tìm thấy thông tin hồ sơ để gửi lời nhắn." }));
            return;
        }
        if (!isLoggedIn) {
            triggerToast(false, t("auth.loginSubtitle", { defaultValue: "Vui lòng đăng nhập để gửi lời nhắn." }));
            return;
        }

        try {
            await createGuestbookMutation.mutateAsync({
                profileId: targetProfileId,
                data: { content: commentContent },
            });
            setNewCommentText("");
            triggerToast(true, t("profile.guestbookSendSuccess", { defaultValue: "Đã gửi lời nhắn lên sổ lưu bút thành công!" }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.guestbookSendError", { defaultValue: "Không thể gửi lời nhắn, vui lòng thử lại." });
            triggerToast(false, errorMsg);
        }
    };

    const handleDeleteGuestbook = async (commentId: string) => {
        if (!targetProfileId) return;
        try {
            await deleteGuestbookMutation.mutateAsync({ profileId: targetProfileId, id: commentId });
            triggerToast(true, t("profile.guestbookDeleteSuccess", { defaultValue: "Đã xóa lời nhắn." }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.guestbookDeleteError", { defaultValue: "Không thể xóa lời nhắn." });
            triggerToast(false, errorMsg);
        }
    };

    const toggleLikeComment = (id: string) => {
        setLikedCommentsMap((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    // Library Games
    const { data: rawLibraryGames = [], isLoading: isLibraryGamesLoading } = useLibraryGamesQuery(
        targetProfileId,
        Boolean(targetProfileId) && isGamesOrOverviewTab
    );
    const createLibraryGameMutation = useCreateLibraryGameMutation();
    const deleteLibraryGameMutation = useDeleteLibraryGameMutation();

    const displayedLibraryGames = useMemo<LibraryGame[]>(() => {
        if (!Array.isArray(rawLibraryGames)) return [];
        return rawLibraryGames.map((g) => ({
            id: g.id,
            name: g.name,
            logo: g.logo || DEFAULT_GAME_LOGO,
            hours: g.hours ?? 0,
            lastPlayed: g.lastPlayed || t("profile.recently", { defaultValue: "Gần đây" }),
            achievements: g.achievements ?? 0,
            totalAchievements: g.totalAchievements ?? 0,
            keyStat: g.keyStat || (g.hours ? `${g.hours}h` : t("profile.playing", { defaultValue: "Đang chơi" })),
            rank: g.rank || "Player",
            mvpCount: g.mvpCount || "0",
            kdRatio: g.kdRatio || "1.0",
            tagColor: g.tagColor || "bg-primary",
            isFeatured: false,
        }));
    }, [rawLibraryGames, t]);

    const handleAddLibraryGame = async (gameData: { name: string; hours?: number; rank?: string; logo?: string }) => {
        try {
            await createLibraryGameMutation.mutateAsync({
                name: gameData.name,
                hours: gameData.hours || 0,
                rank: gameData.rank || "Player",
                logo: gameData.logo || DEFAULT_GAME_LOGO,
                keyStat: `${gameData.hours || 0}h`,
            });
            triggerToast(true, t("profile.addGameSuccess", { defaultValue: "Đã thêm game vào thư viện thành công!" }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.addGameError", { defaultValue: "Không thể thêm game vào thư viện." });
            triggerToast(false, errorMsg);
        }
    };

    const handleDeleteLibraryGame = async (gameId: string | number) => {
        const idStr = String(gameId);
        if (!isUuid(idStr)) return;
        try {
            await deleteLibraryGameMutation.mutateAsync(idStr);
            triggerToast(true, t("profile.removeGameSuccess", { defaultValue: "Đã xóa game khỏi thư viện." }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.removeGameError", { defaultValue: "Không thể xóa game khỏi thư viện." });
            triggerToast(false, errorMsg);
        }
    };

    return {
        isGuestbookLoading,
        displayedGuestbookComments,
        newCommentText,
        setNewCommentText,
        isSendingGuestbook: createGuestbookMutation.isPending,
        handleAddGuestbook,
        handleDeleteGuestbook,
        toggleLikeComment,
        isLibraryGamesLoading,
        isAddingLibraryGame: createLibraryGameMutation.isPending,
        displayedLibraryGames,
        handleAddLibraryGame,
        handleDeleteLibraryGame,
    };
}
