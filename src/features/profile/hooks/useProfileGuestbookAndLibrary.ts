import React, { useMemo, useState } from "react";
import {
    useGuestbookCommentsQuery,
    useCreateGuestbookCommentMutation,
    useDeleteGuestbookCommentMutation,
    useLibraryGamesQuery,
    useDeleteLibraryGameMutation,
} from "@/shared/api/useQueries";
import type { CreateLibraryGameDto } from "@/shared/api/types";
import { useUpsertLibraryGame } from "@/features/game/hooks/useUpsertLibraryGame";
import { resolveLibraryGameArtwork } from "@/features/game/utils/gameHubHelpers";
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

    const [newCommentText, setNewCommentText] = useState("");
    const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
    const [deletingGameId, setDeletingGameId] = useState<string | null>(null);

    const displayedGuestbookComments = useMemo<GuestbookComment[]>(() => {
        if (!Array.isArray(rawGuestbookComments)) return [];
        return rawGuestbookComments.map((c) => {
            const authorName = c.author?.name || c.author?.username || c.authorName || c.authorUsername || t("profile.defaultGamerName");
            const authorAvatar = c.author?.avatarUrl || c.author?.avatar_url || c.author?.avatar || c.authorAvatar || "";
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
                    : t("time.justNow"),
                content: c.content,
                likes: c.likes || 0,
                isLiked: false,
                authorId: c.authorId || c.author?.id,
                canDelete,
            };
        });
    }, [rawGuestbookComments, isOwnProfile, currentUserId, language, t]);

    const handleAddGuestbook = async (e: React.FormEvent) => {
        e.preventDefault();
        const commentContent = newCommentText.trim();
        if (!commentContent) return;
        if (!targetProfileId) {
            triggerToast(false, t("profile.guestbookProfileNotFound"));
            return;
        }
        if (!isLoggedIn) {
            triggerToast(false, t("profile.guestbookLoginRequired"));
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
        if (!targetProfileId || deletingCommentId === commentId) return;
        setDeletingCommentId(commentId);
        try {
            await deleteGuestbookMutation.mutateAsync({ profileId: targetProfileId, id: commentId });
            triggerToast(true, t("profile.guestbookDeleteSuccess", { defaultValue: "Đã xóa lời nhắn." }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.guestbookDeleteError", { defaultValue: "Không thể xóa lời nhắn." });
            triggerToast(false, errorMsg);
        } finally {
            setDeletingCommentId(null);
        }
    };

    const toggleLikeComment = (_id: string) => {};

    // Library Games
    const { data: rawLibraryGames = [], isLoading: isLibraryGamesLoading } = useLibraryGamesQuery(
        targetProfileId,
        Boolean(targetProfileId) && isGamesOrOverviewTab
    );
    const { saveLibraryGame, isSaving: isSavingLibraryGame } = useUpsertLibraryGame();
    const deleteLibraryGameMutation = useDeleteLibraryGameMutation();

    const displayedLibraryGames = useMemo<LibraryGame[]>(() => {
        if (!Array.isArray(rawLibraryGames)) return [];
        return rawLibraryGames.map((g) => {
            const totalAch = g.totalAchievements ?? 0;
            const unlockedAch = g.achievements ?? 0;
            const completion = totalAch > 0 ? Math.min(100, Math.round((unlockedAch / totalAch) * 100)) : undefined;
            return {
                id: g.id,
                gameAppid: g.gameAppid ?? null,
                slug: g.game?.slug ?? null,
                name: g.name,
                logo: resolveLibraryGameArtwork(g, []) || DEFAULT_GAME_LOGO,
                hours: g.hours ?? 0,
                lastPlayed: g.lastPlayed || t("profile.recently", { defaultValue: "Gần đây" }),
                achievements: unlockedAch,
                totalAchievements: totalAch,
                completion,
                keyStat: g.keyStat || (g.hours ? t("profile.hoursShortUnit", { hours: g.hours }) : t("profile.playing")),
                rank: g.rank || t("profile.defaultRank"),
                mvpCount: g.mvpCount || "0",
                kdRatio: g.kdRatio || "1.0",
                tagColor: g.tagColor || "bg-primary",
                isFeatured: false,
            };
        });
    }, [rawLibraryGames, t]);

    const handleSaveLibraryGame = async ({ id, dto }: { id?: string; dto: CreateLibraryGameDto }) => {
        try {
            const payload =
                id || dto.gameAppid
                    ? dto
                    : {
                          ...dto,
                          logo: dto.logo || DEFAULT_GAME_LOGO,
                          rank: dto.rank || t("profile.defaultRank"),
                          keyStat: dto.keyStat || `${dto.hours || 0}h`,
                      };
            await saveLibraryGame({ id, dto: payload });
            triggerToast(
                true,
                id
                    ? t("game.myGames.updatedSuccess")
                    : t("profile.addGameSuccess", { defaultValue: "Đã thêm game vào thư viện thành công!" })
            );
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.addGameError", { defaultValue: "Không thể thêm game vào thư viện." });
            triggerToast(false, errorMsg);
            throw err;
        }
    };

    const handleAddLibraryGame = async (gameData: { name: string; hours?: number; rank?: string; logo?: string }) => {
        await handleSaveLibraryGame({
            dto: {
                name: gameData.name,
                hours: gameData.hours || 0,
                rank: gameData.rank || t("profile.defaultRank"),
                logo: gameData.logo || DEFAULT_GAME_LOGO,
                keyStat: `${gameData.hours || 0}h`,
            },
        });
    };

    const handleDeleteLibraryGame = async (gameId: string | number) => {
        const idStr = String(gameId);
        if (!isUuid(idStr) || deletingGameId === idStr) return;
        setDeletingGameId(idStr);
        try {
            await deleteLibraryGameMutation.mutateAsync(idStr);
            triggerToast(true, t("profile.removeGameSuccess", { defaultValue: "Đã xóa game khỏi thư viện." }));
        } catch (err: unknown) {
            const errorMsg =
                (err as { message?: string })?.message ||
                t("profile.removeGameError", { defaultValue: "Không thể xóa game khỏi thư viện." });
            triggerToast(false, errorMsg);
        } finally {
            setDeletingGameId(null);
        }
    };

    return {
        isGuestbookLoading,
        displayedGuestbookComments,
        newCommentText,
        setNewCommentText,
        isSendingGuestbook: createGuestbookMutation.isPending,
        deletingCommentId,
        handleAddGuestbook,
        handleDeleteGuestbook,
        toggleLikeComment,
        isLibraryGamesLoading,
        isAddingLibraryGame: isSavingLibraryGame,
        deletingGameId,
        rawLibraryGames: Array.isArray(rawLibraryGames) ? rawLibraryGames : [],
        displayedLibraryGames,
        handleSaveLibraryGame,
        handleAddLibraryGame,
        handleDeleteLibraryGame,
    };
}
