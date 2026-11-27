import React, { useState } from "react";
import {
    Microphone,
    Globe,
    Trophy,
    CircleNotch,
    SignIn,
    SignOut,
    Trash,
    X,
    ChatCircleDots,
    Crown,
    LockKey,
    LockKeyOpen,
    CaretDown,
} from "@phosphor-icons/react";
import type { SquadDto } from "@/shared/api/types";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { formatTimeAgo } from "@/shared/utils/formatTimeAgo";
import { cn } from "@/shared/utils/cn";
import { buildSlotTelemetry, type SquadGameVisual } from "../utils/squadHelpers";

export interface SquadLobbyRowProps {
    squad: SquadDto;
    visual: SquadGameVisual;
    currentUserId?: string;
    isExpanded: boolean;
    isBusy: boolean;
    onToggleExpand: () => void;
    onJoin: (squadId: string) => void;
    onLeave: (squadId: string) => void;
    onKick: (squadId: string, targetUserId: string) => void;
    onToggleStatus: (squad: SquadDto) => void;
    onDelete: (squadId: string) => void;
    onMessageLeader: (leaderId: string) => void;
    onOpenProfile: (username: string) => void;
}

export const SquadLobbyRow: React.FC<SquadLobbyRowProps> = ({
    squad,
    visual,
    currentUserId,
    isExpanded,
    isBusy,
    onToggleExpand,
    onJoin,
    onLeave,
    onKick,
    onToggleStatus,
    onDelete,
    onMessageLeader,
    onOpenProfile,
}) => {
    const [imageError, setImageError] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const slots = buildSlotTelemetry(squad.memberCount, squad.maxMembers, squad.status);
    const hasArtwork = Boolean(visual.artworkUrl && !imageError);

    const handlePrimaryAction = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (squad.isJoined) {
            onLeave(squad.id);
        } else if (squad.status === "open") {
            onJoin(squad.id);
        }
    };

    return (
        <article
            className={cn(
                "group relative w-full rounded-2xl overflow-hidden transition-all duration-200",
                "shadow-sm hover:shadow-lg hover:shadow-black/25",
                squad.isJoined && "ring-1 ring-primary/60",
                squad.status === "closed" && "opacity-75"
            )}
        >
            {/* Atmospheric Backdrop Layer — Real Game Artwork or Curated Rich Gradient (Zero Border Lines) */}
            <div className={cn("absolute inset-0 bg-gradient-to-r", visual.gradientClass)} aria-hidden="true">
                {hasArtwork && visual.artworkUrl ? (
                    <>
                        <img
                            src={visual.artworkUrl}
                            alt=""
                            loading="lazy"
                            onError={() => setImageError(true)}
                            className="w-full h-full object-cover object-center opacity-80 group-hover:opacity-90 transition-all duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/35 via-[#0b111e]/78 to-[#0a0e17]/95" />
                    </>
                ) : (
                    <div className={cn("absolute inset-0 bg-gradient-to-br opacity-100", visual.glowClass)} />
                )}
            </div>

            {/* Compact Main Strip: Game + Title | Requirements | Slot Pips + Action */}
            <div
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={onToggleExpand}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggleExpand();
                    }
                }}
                className="relative z-10 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
                {/* Left Core: Game + Title + Concise Requirements */}
                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/12 backdrop-blur-xs text-[11px] font-bold text-sky-200 shrink-0 max-w-[160px]">
                            <span className={cn("size-1.5 rounded-full shrink-0", visual.accentClass)} />
                            <span className="truncate">{squad.gameName}</span>
                        </span>

                        <h3 className="text-sm sm:text-[15px] font-bold text-white truncate leading-snug">
                            {squad.title}
                        </h3>

                        {squad.isLeader && (
                            <Crown
                                className="size-3.5 text-amber-400 shrink-0"
                                weight="fill"
                                aria-label="Bạn là đội trưởng"
                            />
                        )}
                    </div>

                    {/* Concise Requirements Row */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-white/85 backdrop-blur-xs">
                            <Globe className="size-3 text-sky-300" />
                            <span>{squad.region}</span>
                        </span>

                        {squad.rankRequirement && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 backdrop-blur-xs">
                                <Trophy className="size-3 text-amber-400" weight="fill" />
                                <span className="max-w-[140px] truncate">{squad.rankRequirement}</span>
                            </span>
                        )}

                        {squad.micRequired && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 backdrop-blur-xs">
                                <Microphone className="size-3" weight="fill" />
                                <span>Mic</span>
                            </span>
                        )}

                        {slots.isClosed && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/10 text-white/55">
                                Đã đóng
                            </span>
                        )}
                    </div>
                </div>

                {/* Right Core: Signature Slot Telemetry Pips + Direct Action */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    {/* Slot Telemetry */}
                    <div
                        className="flex items-center gap-2"
                        aria-label={`${slots.filled} trên ${slots.total} thành viên`}
                    >
                        {slots.mode === "pips" ? (
                            <div className="flex items-center gap-1" aria-hidden="true">
                                {Array.from({ length: slots.total }).map((_, idx) => {
                                    const filled = idx < slots.filled;
                                    return (
                                        <span
                                            key={idx}
                                            className={cn(
                                                "w-1.5 h-3.5 rounded-full transition-colors",
                                                filled
                                                    ? slots.isFull
                                                        ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                                                        : "bg-primary shadow-[0_0_8px_rgba(22,136,232,0.55)]"
                                                    : "bg-white/18"
                                            )}
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden" aria-hidden="true">
                                <div
                                    className={cn(
                                        "h-full rounded-full transition-all",
                                        slots.isFull ? "bg-amber-400" : "bg-primary"
                                    )}
                                    style={{ width: `${slots.fillPercent}%` }}
                                />
                            </div>
                        )}

                        <span
                            className={cn(
                                "text-xs font-extrabold tabular-nums min-w-[2.25rem] text-right",
                                slots.isFull ? "text-amber-300" : "text-white"
                            )}
                        >
                            {slots.filled}/{slots.total}
                        </span>
                    </div>

                    {/* Direct Join / Leave / Status Action */}
                    <div className="flex items-center gap-1.5">
                        {squad.isJoined ? (
                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={handlePrimaryAction}
                                className="h-8 px-3.5 rounded-full bg-white/12 hover:bg-rose-500/85 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {isBusy ? (
                                    <CircleNotch className="size-3.5 animate-spin" />
                                ) : (
                                    <SignOut className="size-3.5" />
                                )}
                                <span>Rời</span>
                            </button>
                        ) : squad.status === "open" ? (
                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={handlePrimaryAction}
                                className="h-8 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-primary/30 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {isBusy ? (
                                    <CircleNotch className="size-3.5 animate-spin" />
                                ) : (
                                    <SignIn className="size-3.5" weight="bold" />
                                )}
                                <span>Vào đội</span>
                            </button>
                        ) : (
                            <span className="h-8 px-3.5 rounded-full bg-white/8 text-white/45 text-xs font-bold inline-flex items-center">
                                {slots.isClosed ? "Đã đóng" : "Đủ slot"}
                            </span>
                        )}

                        <span
                            aria-hidden="true"
                            className={cn(
                                "size-7 rounded-full flex items-center justify-center text-white/45 group-hover:text-white/80 transition-transform duration-200",
                                isExpanded && "rotate-180 text-white"
                            )}
                        >
                            <CaretDown className="size-3.5" />
                        </span>
                    </div>
                </div>
            </div>

            {/* Borderless Glass Detail Drawer (Members, Description, DM, Leader Controls) */}
            {isExpanded && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative z-10 bg-black/45 backdrop-blur-md px-4 py-3.5 sm:px-5 space-y-3 animate-fade-in"
                >
                    {(squad.description || squad.createdAt) && (
                        <div className="flex items-start justify-between gap-3">
                            {squad.description ? (
                                <p className="text-xs text-white/80 leading-relaxed max-w-2xl">
                                    {squad.description}
                                </p>
                            ) : (
                                <span className="text-xs text-white/45 italic">Không có mô tả thêm</span>
                            )}
                            <span className="text-[11px] text-white/45 shrink-0">
                                {formatTimeAgo(squad.createdAt)}
                            </span>
                        </div>
                    )}

                    {/* Member Roster */}
                    <div className="flex items-center flex-wrap gap-1.5">
                        {squad.members.map((member) => (
                            <div
                                key={member.userId}
                                className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-white/10 text-xs"
                            >
                                <UserAvatar
                                    src={member.avatarUrl}
                                    name={member.name}
                                    className="w-5 h-5"
                                    textClassName="text-[9px]"
                                />
                                <button
                                    type="button"
                                    onClick={() => onOpenProfile(member.username)}
                                    className="font-semibold text-white/90 hover:text-sky-300 transition-colors cursor-pointer"
                                >
                                    {member.name}
                                </button>
                                {member.role === "leader" && (
                                    <Crown className="size-3 text-amber-400" weight="fill" />
                                )}
                                {squad.isLeader && member.userId !== currentUserId && (
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => onKick(squad.id, member.userId)}
                                        title="Mời ra khỏi phòng"
                                        aria-label={`Mời ${member.name} ra khỏi phòng`}
                                        className="text-white/45 hover:text-rose-400 transition-colors cursor-pointer ml-0.5"
                                    >
                                        <X className="size-3" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Secondary Actions */}
                    <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                        {!squad.isLeader && currentUserId ? (
                            <button
                                type="button"
                                onClick={() => onMessageLeader(squad.leaderId)}
                                className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/16 text-xs font-semibold text-white/85 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <ChatCircleDots className="size-3.5 text-sky-300" />
                                <span>Nhắn đội trưởng</span>
                            </button>
                        ) : (
                            <span />
                        )}

                        {squad.isLeader && (
                            <div className="flex items-center gap-2 ml-auto">
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onToggleStatus(squad)}
                                    className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    {squad.status === "closed" ? (
                                        <>
                                            <LockKeyOpen className="size-3.5 text-emerald-400" />
                                            <span>Mở lại phòng</span>
                                        </>
                                    ) : (
                                        <>
                                            <LockKey className="size-3.5 text-amber-400" />
                                            <span>Đóng phòng</span>
                                        </>
                                    )}
                                </button>

                                {confirmingDelete ? (
                                    <div className="inline-flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => {
                                                setConfirmingDelete(false);
                                                onDelete(squad.id);
                                            }}
                                            className="h-8 px-3 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            Xác nhận xóa
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmingDelete(false)}
                                            className="h-8 px-2.5 rounded-full bg-white/10 hover:bg-white/16 text-white/80 text-xs font-semibold cursor-pointer"
                                        >
                                            Hủy
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmingDelete(true)}
                                        className="h-8 px-3 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        <Trash className="size-3.5" />
                                        <span>Xóa phòng</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </article>
    );
};
