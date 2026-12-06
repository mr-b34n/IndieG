import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
    BookmarkSimple,
    Check,
    Clock,
    GameController,
    PencilSimple,
    PushPin,
    Trash,
    Trophy,
    Users,
} from "@phosphor-icons/react";
import type { LibraryGameDto } from "@/shared/api/types";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { cn } from "@/shared/utils/cn";
import type { GameData } from "../types";
import {
    findCatalogMatchForLibraryGame,
    getAchievementCompletionRatio,
    isLibraryEntryCompleted,
    resolveLibraryGameArtwork,
    resolveLibraryGameCommunityId,
    resolveLibraryGameSlug,
} from "../utils/gameHubHelpers";

export interface LibraryGameCardProps {
    entry: LibraryGameDto;
    catalogGames: readonly GameData[];
    isPinned: boolean;
    isFollowing: boolean;
    onTogglePin: (slug: string, name: string) => void;
    onToggleFollow: (slug: string) => void;
    onEdit: (entry: LibraryGameDto) => void;
    onDelete: (id: string) => Promise<void> | void;
    isDeleting?: boolean;
}

export const LibraryGameCard: React.FC<LibraryGameCardProps> = ({
    entry,
    catalogGames,
    isPinned,
    isFollowing,
    onTogglePin,
    onToggleFollow,
    onEdit,
    onDelete,
    isDeleting = false,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [failedArtworkUrl, setFailedArtworkUrl] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const confirmArmedAtRef = useRef<number>(0);

    useEffect(() => {
        if (!confirmDelete) return;
        const timer = window.setTimeout(() => {
            setConfirmDelete(false);
        }, 3000);
        return () => window.clearTimeout(timer);
    }, [confirmDelete]);

    const targetSlug = resolveLibraryGameSlug(entry, catalogGames);
    const matchedCatalog = findCatalogMatchForLibraryGame(entry, catalogGames);
    const communityId = resolveLibraryGameCommunityId(entry, catalogGames);
    const artworkUrl = resolveLibraryGameArtwork(entry, catalogGames);
    const imageError = Boolean(artworkUrl && failedArtworkUrl === artworkUrl);
    const hasRealDetailPage = Boolean(entry.gameAppid || entry.game?.slug || matchedCatalog);

    const hours = entry.hours ?? 0;
    const unlocked = entry.achievements ?? 0;
    const total = entry.totalAchievements ?? 0;
    const completionPct = Math.round(getAchievementCompletionRatio(entry) * 100);
    const isCompleted = isLibraryEntryCompleted(entry);

    const handleCardClick = () => {
        if (isDeleting) return;
        if (!hasRealDetailPage) {
            onEdit(entry);
            return;
        }
        navigate({ to: "/game/$gameSlug", params: { gameSlug: targetSlug } });
    };

    const handleCommunityClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (communityId) {
            navigate({
                to: "/community/$communityId",
                params: { communityId },
            });
        }
    };

    const handleDeleteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isDeleting) return;
        if (!confirmDelete) {
            confirmArmedAtRef.current = Date.now();
            setConfirmDelete(true);
            return;
        }
        // Ignore rapid accidental double-clicks within 250ms before user reads "Confirm?"
        if (Date.now() - confirmArmedAtRef.current < 250) {
            return;
        }
        setConfirmDelete(false);
        void onDelete(entry.id);
    };

    return (
        <div
            onClick={handleCardClick}
            onMouseLeave={() => setConfirmDelete(false)}
            className="group relative w-full flex flex-col rounded-xl bg-surface-inner/60 hover:bg-surface-inner p-2.5 sm:p-3 cursor-pointer select-none"
        >
            {/* 1. Artwork Window (16:9) */}
            <div className="relative w-full aspect-[16/9] overflow-hidden rounded-lg bg-black/40">
                {artworkUrl && !imageError ? (
                    <img
                        src={artworkUrl}
                        alt={entry.name}
                        loading="lazy"
                        onError={() => setFailedArtworkUrl(artworkUrl)}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-surface-inner text-text-faint/30 px-3 text-center">
                        <GameController className="w-8 h-8 opacity-30 mb-1" />
                        <span className="text-[10px] font-mono font-medium text-text-faint/60 uppercase tracking-widest line-clamp-1">
                            {entry.name}
                        </span>
                    </div>
                )}

                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />

                {/* Top Left: Quick Pin & Follow actions */}
                <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onTogglePin(targetSlug, entry.name);
                        }}
                        title={isPinned ? t("game.myGames.unpinSidebar") : t("game.myGames.pinSidebar")}
                        className={cn(
                            "w-7 h-7 rounded-lg backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer",
                            isPinned
                                ? "bg-primary text-white shadow-xs"
                                : "bg-black/65 text-white/80 hover:text-white hover:bg-black/85"
                        )}
                    >
                        <PushPin className="w-3.5 h-3.5" weight={isPinned ? "fill" : "regular"} />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleFollow(targetSlug);
                        }}
                        title={isFollowing ? t("game.following") : t("game.followGame")}
                        className={cn(
                            "w-7 h-7 rounded-lg backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer",
                            isFollowing
                                ? "bg-emerald-500/85 text-white shadow-xs"
                                : "bg-black/65 text-white/80 hover:text-white hover:bg-black/85"
                        )}
                    >
                        <BookmarkSimple className="w-3.5 h-3.5" weight={isFollowing ? "fill" : "regular"} />
                    </button>
                </div>

                {/* Top Right: Rank or Completed badge */}
                <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                    {isCompleted && (
                        <span
                            title={t("game.myGames.completedBadge")}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/90 text-black text-[10px] font-extrabold shadow-xs"
                        >
                            <Trophy className="w-3 h-3" weight="fill" />
                            <span>100%</span>
                        </span>
                    )}
                    {entry.rank && (
                        <span className="px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-white/95 text-[10px] font-bold shadow-xs max-w-[110px] truncate">
                            {entry.rank}
                        </span>
                    )}
                </div>

                {/* Bottom Left: Hours badge */}
                <div className="absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-white/90 text-[11px] font-bold tabular-nums">
                    <Clock className="w-3 h-3 text-primary" weight="bold" />
                    <span>{t("game.myGames.hoursUnit", { hours })}</span>
                </div>
            </div>

            {/* 2. Body */}
            <div className="pt-2.5 px-0.5 flex flex-col justify-between flex-1 gap-2">
                <div className="flex flex-col min-w-0 gap-1">
                    <h3
                        className="text-sm sm:text-base font-semibold text-text line-clamp-1 leading-snug"
                        title={entry.name}
                    >
                        {entry.name}
                    </h3>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-text-muted">
                        <span className="truncate">
                            {entry.lastPlayed
                                ? t("game.myGames.lastPlayedAt", { date: entry.lastPlayed })
                                : hours > 0
                                  ? t("game.myGames.inRotation")
                                  : t("game.myGames.backlogStatus")}
                        </span>
                        {matchedCatalog?.genres && matchedCatalog.genres.length > 0 && (
                            <span className="text-sky-400 font-medium shrink-0">
                                #{matchedCatalog.genres[0].replace(/\s+/g, "")}
                            </span>
                        )}
                    </div>

                    {/* Achievement progress bar */}
                    {total > 0 && (
                        <div className="mt-1 flex flex-col gap-1 tabular-nums">
                            <div className="flex items-center justify-between text-[10px] font-semibold text-text-muted">
                                <span>{t("game.achievements")}</span>
                                <span className={isCompleted ? "text-amber-400 font-bold" : "text-text"}>
                                    {unlocked} / {total} ({completionPct}%)
                                </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
                                <div
                                    className={cn(
                                        "h-full rounded-full transition-all duration-300",
                                        isCompleted ? "bg-amber-400" : "bg-primary"
                                    )}
                                    style={{ width: `${completionPct}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. Footer Actions */}
                <div className="pt-2 mt-auto flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(entry);
                            }}
                            title={t("game.myGames.editEntry")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover text-[11px] font-semibold text-text-muted hover:text-text transition-colors cursor-pointer"
                        >
                            <PencilSimple className="w-3.5 h-3.5" />
                            <span>{t("common.edit")}</span>
                        </button>

                        <button
                            type="button"
                            disabled={isDeleting}
                            onClick={handleDeleteClick}
                            onBlur={() => setConfirmDelete(false)}
                            title={confirmDelete ? t("game.myGames.confirmRemove") : t("profile.removeFromLibrary")}
                            className={cn(
                                "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50",
                                confirmDelete
                                    ? "bg-rose-500 text-white"
                                    : "bg-surface hover:bg-rose-500/15 text-text-muted hover:text-rose-400"
                            )}
                        >
                            {confirmDelete ? (
                                <>
                                    <Check className="w-3.5 h-3.5" weight="bold" />
                                    <span>{t("game.myGames.confirmShort")}</span>
                                </>
                            ) : (
                                <Trash className="w-3.5 h-3.5" />
                            )}
                        </button>
                    </div>

                    {communityId && (
                        <button
                            type="button"
                            onClick={handleCommunityClick}
                            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-text hover:text-primary bg-surface-hover/80 hover:bg-surface-hover rounded-full cursor-pointer transition-colors shrink-0"
                            title={t("game.visitCommunity")}
                        >
                            <Users className="w-3.5 h-3.5 text-primary" />
                            <span>{t("game.hubShort")}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
