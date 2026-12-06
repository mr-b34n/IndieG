import React, { useCallback, useEffect, useState } from "react";
import {
    X,
    UserCircle,
    UsersThree,
    Prohibit,
    CalendarBlank,
    Handshake,
    Trophy,
    CircleNotch,
} from "@phosphor-icons/react";
import type { ConversationDto } from "@/shared/api/types";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { useTranslation, type TranslateFn } from "@/shared/hooks/useTranslate";
import { cn } from "@/shared/utils/cn";
import { usePeerDossier } from "../hooks/usePeerDossier";
import { getPeerFallbackGradient } from "../utils/messageHelpers";

interface PeerDossierPanelProps {
    conversation: ConversationDto | null;
    isOnline: boolean;
    isOpen: boolean;
    onClose: () => void;
    onOpenProfile: (username: string) => void;
    onOpenSquad: () => void;
}

function formatFriendshipLabel(status: string | null, t: TranslateFn): string {
    switch (status) {
        case "accepted":
        case "friends":
            return t("messages.dossier.friendship.friends");
        case "pending_incoming":
            return t("messages.dossier.friendship.pendingIncoming");
        case "pending_outgoing":
            return t("messages.dossier.friendship.pendingOutgoing");
        case "blocked":
            return t("messages.dossier.friendship.blocked");
        default:
            return t("messages.dossier.friendship.none");
    }
}

function formatMemberSince(createdAt: string | undefined, t: TranslateFn): string | null {
    if (!createdAt) return null;
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return null;
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return t("messages.dossier.memberSinceValue", { month, year: date.getFullYear() });
}

export const PeerDossierPanel: React.FC<PeerDossierPanelProps> = ({
    conversation,
    isOnline,
    isOpen,
    onClose,
    onOpenProfile,
    onOpenSquad,
}) => {
    const { t } = useTranslation();
    const peer = conversation?.peer ?? null;
    const [confirmingPeerId, setConfirmingPeerId] = useState<string | null>(null);
    const confirmingBlock = Boolean(peer && isOpen && confirmingPeerId === peer.id);

    const {
        profile,
        loadingProfile,
        friendshipStatus,
        loadingFriendship,
        blockPeer,
        blockingPeer,
    } = usePeerDossier(isOpen && peer ? peer.id : null);

    const handleClose = useCallback(() => {
        setConfirmingPeerId(null);
        onClose();
    }, [onClose]);

    // Allow Escape to close drawer on < xl viewports
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && window.innerWidth < 1280) {
                handleClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, handleClose]);

    if (!isOpen || !peer) return null;

    const coverUrl = profile?.coverUrl || null;
    const rank = profile?.rank || null;
    const memberSince = formatMemberSince(profile?.createdAt, t);
    const isAlreadyBlocked = friendshipStatus === "blocked";
    const fallbackGradient = getPeerFallbackGradient(peer.username || peer.id);

    const handleConfirmBlock = async () => {
        try {
            await blockPeer(peer.id);
            setConfirmingPeerId(null);
        } catch {
            // Toast already handled by hook
        }
    };

    const panelContent = (
        <div className="flex flex-col h-full bg-surface overflow-y-auto">
            {/* Atmospheric Cover Header */}
            <div className="relative h-28 shrink-0 overflow-hidden">
                {coverUrl ? (
                    <img
                        src={coverUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                    />
                ) : (
                    <div
                        className={cn(
                            "w-full h-full bg-gradient-to-br",
                            fallbackGradient
                        )}
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/25 to-surface" />

                <button
                    type="button"
                    onClick={handleClose}
                    aria-label={t("messages.dossier.closeAria")}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-sm flex items-center justify-center cursor-pointer"
                >
                    <X className="size-4" />
                </button>
            </div>

            {/* Identity */}
            <div className="px-5 -mt-9 relative z-10 flex flex-col items-start">
                <div className="relative">
                    <UserAvatar
                        src={profile?.avatarUrl || peer.avatarUrl}
                        name={profile?.name || peer.name}
                        className="w-16 h-16 ring-4 ring-surface"
                        textClassName="text-lg"
                    />
                    {isOnline && (
                        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full ring-3 ring-surface bg-success-500" />
                    )}
                </div>

                <h2 className="mt-3 text-base font-bold tracking-[-0.015em] text-text truncate w-full">
                    {profile?.name || peer.name}
                </h2>
                <p className="text-xs text-text-muted truncate w-full">
                    @{peer.username}
                </p>

                {/* Status & Rank Pills */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span
                        className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold",
                            isOnline
                                ? "bg-success-500/12 text-success-500"
                                : "bg-surface-inner text-text-muted"
                        )}
                    >
                        {isOnline && (
                            <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                        )}
                        {isOnline ? t("messages.dossier.online") : t("messages.dossier.offline")}
                    </span>

                    {rank && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-primary text-[11px] font-semibold">
                            <Trophy className="size-3" />
                            <span>{rank}</span>
                        </span>
                    )}
                </div>
            </div>

            {/* Details Summary */}
            <div className="px-5 mt-5 space-y-4 flex-1">
                <div className="rounded-2xl bg-surface-inner p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 text-text-muted">
                            <Handshake className="size-4 text-text-faint" />
                            <span>{t("messages.dossier.connectionLabel")}</span>
                        </span>
                        <span className="font-semibold text-text">
                            {loadingFriendship
                                ? "..."
                                : formatFriendshipLabel(friendshipStatus, t)}
                        </span>
                    </div>

                    {(loadingProfile || memberSince) && (
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-2 text-text-muted">
                                <CalendarBlank className="size-4 text-text-faint" />
                                <span>{t("messages.dossier.joinedLabel")}</span>
                            </span>
                            <span className="font-semibold text-text tabular-nums">
                                {loadingProfile ? "..." : memberSince}
                            </span>
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="space-y-1.5">
                    <button
                        type="button"
                        onClick={() => onOpenProfile(peer.username)}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text cursor-pointer"
                    >
                        <UserCircle className="size-4 text-primary" />
                        <span>{t("messages.dossier.viewProfile")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={onOpenSquad}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text cursor-pointer"
                    >
                        <UsersThree className="size-4 text-primary" />
                        <span>{t("messages.dossier.findSquad")}</span>
                    </button>
                </div>
            </div>

            {/* Safety / Block 2-Step Inline */}
            <div className="p-5 pt-3 shrink-0">
                {isAlreadyBlocked ? (
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-accent-500/10 text-accent-400 text-xs font-semibold text-center">
                        {t("messages.dossier.alreadyBlocked")}
                    </div>
                ) : confirmingBlock ? (
                    <div className="rounded-2xl bg-accent-500/10 p-3 space-y-2.5">
                        <p className="text-xs text-text leading-relaxed">
                            {t("messages.dossier.confirmBlockText", { name: peer.name })}
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={blockingPeer}
                                onClick={() => void handleConfirmBlock()}
                                className="flex-1 h-8 rounded-lg bg-accent-500 hover:bg-accent-400 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                {blockingPeer && <CircleNotch className="size-3.5" />}
                                <span>{t("messages.dossier.confirmBlockButton")}</span>
                            </button>
                            <button
                                type="button"
                                disabled={blockingPeer}
                                onClick={() => setConfirmingPeerId(null)}
                                className="h-8 px-3 rounded-lg bg-surface hover:bg-surface-hover text-text-muted text-xs font-semibold cursor-pointer"
                            >
                                {t("messages.dossier.cancel")}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setConfirmingPeerId(peer.id)}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl hover:bg-accent-500/10 text-text-muted hover:text-accent-400 text-xs font-semibold cursor-pointer"
                    >
                        <Prohibit className="size-4" />
                        <span>{t("messages.dossier.blockUser")}</span>
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop floating rounded right card (>= xl) */}
            <aside
                aria-label={t("messages.dossier.panelAria")}
                className="hidden xl:flex w-[308px] shrink-0 flex-col rounded-[26px] ring-1 ring-border-subtle/80 dark:ring-white/[0.07] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.7)] h-full min-h-0 overflow-hidden"
            >
                {panelContent}
            </aside>

            {/* Tablet & Mobile floating rounded drawer (< xl) */}
            <div className="xl:hidden fixed inset-0 z-[120] flex justify-end p-2.5">
                <div
                    className="fixed inset-0 bg-black/55 backdrop-blur-xs"
                    onClick={handleClose}
                />
                <aside
                    aria-label={t("messages.dossier.panelAria")}
                    className="relative z-10 w-[308px] max-w-[90vw] h-full rounded-[26px] ring-1 ring-border-subtle/80 dark:ring-white/10 shadow-2xl overflow-hidden"
                >
                    {panelContent}
                </aside>
            </div>
        </>
    );
};
