import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppIcon } from "@/shared/components/ui/Icon";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import {
    Users,
    UserPlus,
    MagnifyingGlass,
    UserCheck,
    CaretDown,
    UserMinus,
    Prohibit,
    Check,
    X,
    PaperPlaneRight,
} from "@phosphor-icons/react";
import { useClickOutside } from "../../hooks/useClickOutside";
import { getStatusDotClass } from "../../utils/profileHelpers";
import type { FriendEntry, FriendRequest } from "../../types";

export interface FriendsTabProps {
    friends: FriendEntry[];
    requests: FriendRequest[];
    outgoingRequests?: FriendRequest[];
    blockedUsers?: FriendEntry[];
    currentUserId?: string;
    isActionLoading?: boolean;
    isLoading?: boolean;
    isOwnProfile?: boolean;
    onToggleFriend: (friend: FriendEntry | string) => void;
    onBlockFriend: (friend: FriendEntry | string) => void;
    onAcceptRequest: (req: FriendRequest) => void;
    onDeclineRequest: (id: string) => void;
    onCancelOutgoingRequest?: (id: string) => void;
    onUnblockUser?: (friend: FriendEntry | string) => void;
    t: (key: string, opts?: Record<string, unknown>) => string;
}

const FriendCardMenu = ({
    isFriend,
    isActionLoading = false,
    onUnfriend,
    onBlock,
    t,
}: {
    isFriend: boolean;
    isActionLoading?: boolean;
    onUnfriend: () => void;
    onBlock: () => void;
    t: FriendsTabProps["t"];
}) => {
    const [open, setOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState<"unfriend" | "block" | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    useClickOutside(
        ref,
        () => {
            setOpen(false);
            setConfirmAction(null);
        },
        open
    );

    if (!isFriend) return null;

    return (
        <div className="relative shrink-0" ref={ref}>
            <button
                type="button"
                disabled={isActionLoading}
                onClick={(e) => {
                    e.stopPropagation();
                    setConfirmAction(null);
                    setOpen((v) => !v);
                }}
                className="py-1.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 bg-surface-inner hover:bg-surface-hover disabled:opacity-50 text-text"
            >
                <AppIcon icon={UserCheck} />
                <span>{t("profile.friendAdded")}</span>
                <AppIcon icon={CaretDown} className={`text-[10px] transition-transform ml-0.5 ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <div className="absolute right-0 bottom-full mb-1.5 w-48 bg-surface ring-1 ring-border-subtle rounded-xl shadow-2xl p-1.5 z-50 flex flex-col gap-0.5 animate-fade-in text-left">
                    {confirmAction === "unfriend" ? (
                        <div className="flex items-center gap-1 px-2 py-1" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() => {
                                    onUnfriend();
                                    setConfirmAction(null);
                                    setOpen(false);
                                }}
                                className="flex-1 px-2 py-1 rounded-lg bg-accent-500 text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                            >
                                {t("common.confirm", { defaultValue: "Xác nhận" })}
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                className="px-2 py-1 rounded-lg bg-surface-inner text-text-muted text-[11px] font-semibold hover:text-text cursor-pointer"
                            >
                                {t("common.cancel", { defaultValue: "Hủy" })}
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setConfirmAction("unfriend");
                            }}
                            className="w-full px-3 py-1.5 rounded-lg text-left text-xs font-semibold text-text hover:bg-surface-hover transition-colors flex items-center gap-2 cursor-pointer"
                        >
                            <AppIcon icon={UserMinus} className="text-gold-400 w-3.5 text-center" />
                            <span>{t("profile.unfriend")}</span>
                        </button>
                    )}

                    {confirmAction === "block" ? (
                        <div className="flex items-center gap-1 px-2 py-1" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() => {
                                    onBlock();
                                    setConfirmAction(null);
                                    setOpen(false);
                                }}
                                className="flex-1 px-2 py-1 rounded-lg bg-accent-500 text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                            >
                                {t("profile.blockConfirmBtn", { defaultValue: "Chặn ngay" })}
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                className="px-2 py-1 rounded-lg bg-surface-inner text-text-muted text-[11px] font-semibold hover:text-text cursor-pointer"
                            >
                                {t("common.cancel", { defaultValue: "Hủy" })}
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setConfirmAction("block");
                            }}
                            className="w-full px-3 py-1.5 rounded-lg text-left text-xs font-semibold text-accent-400 hover:bg-accent-500/12 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                            <AppIcon icon={Prohibit} className="w-3.5 text-center" />
                            <span>{t("profile.blockUser")}</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

function resolveProfileParam(handle?: string, username?: string, userId?: string): string | null {
    const cleanHandle = (handle || username || "").trim().replace(/^@+/, "");
    if (cleanHandle && !/\s/.test(cleanHandle)) {
        return `@${cleanHandle}`;
    }
    if (userId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
        return userId;
    }
    return null;
}

export const FriendsTab = ({
    friends,
    requests,
    outgoingRequests = [],
    blockedUsers = [],
    currentUserId,
    isActionLoading = false,
    isLoading = false,
    isOwnProfile = true,
    onToggleFriend,
    onBlockFriend,
    onAcceptRequest,
    onDeclineRequest,
    onCancelOutgoingRequest,
    onUnblockUser,
    t,
}: FriendsTabProps) => {
    const navigate = useNavigate();
    const [subTab, setSubTab] = useState<"list" | "requests" | "outgoing" | "blocked">("list");
    const [search, setSearch] = useState("");
    const activeSubTab = subTab === "blocked" && blockedUsers.length === 0 ? "list" : subTab;

    const visibleFriends = friends.filter((f) => {
        const query = search.trim().toLowerCase();
        if (!query) return true;
        return (
            f.name?.toLowerCase().includes(query) ||
            f.handle?.toLowerCase().includes(query) ||
            f.game?.toLowerCase().includes(query)
        );
    });

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 animate-fade-in">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-surface rounded-2xl p-4 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full skeleton-fb shrink-0" />
                        <div className="flex flex-col gap-1.5 flex-1">
                            <div className="h-4 w-28 rounded-lg skeleton-fb" />
                            <div className="h-3 w-20 rounded-lg skeleton-fb" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 bg-surface p-1.5 rounded-2xl tabular-nums">
                    <button
                        type="button"
                        onClick={() => setSubTab("list")}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                            activeSubTab === "list"
                                ? "bg-primary text-white font-bold"
                                : "text-text-muted hover:text-text hover:bg-surface-hover"
                        }`}
                    >
                        <AppIcon icon={Users} />
                        <span>{t("profile.friendsWidgetTitle")} ({friends.length})</span>
                    </button>

                    {isOwnProfile && (
                        <>
                            <button
                                type="button"
                                onClick={() => setSubTab("requests")}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                    activeSubTab === "requests"
                                        ? "bg-primary text-white font-bold"
                                        : "text-text-muted hover:text-text hover:bg-surface-hover"
                                }`}
                            >
                                <AppIcon icon={UserPlus} />
                                <span>{t("profile.friendRequests")} ({requests.length})</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSubTab("outgoing")}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                    activeSubTab === "outgoing"
                                        ? "bg-primary text-white font-bold"
                                        : "text-text-muted hover:text-text hover:bg-surface-hover"
                                }`}
                            >
                                <AppIcon icon={PaperPlaneRight} className="text-[11px]" />
                                <span>{t("profile.outgoingRequests")} ({outgoingRequests.length})</span>
                            </button>

                            {blockedUsers.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setSubTab("blocked")}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                        activeSubTab === "blocked"
                                            ? "bg-primary text-white font-bold"
                                            : "text-text-muted hover:text-text hover:bg-surface-hover"
                                    }`}
                                >
                                    <AppIcon icon={Prohibit} className="text-[11px]" />
                                    <span>{t("profile.blockedUsers")} ({blockedUsers.length})</span>
                                </button>
                            )}
                        </>
                    )}
                </div>

                {activeSubTab === "list" && (
                    <div className="relative flex-1 sm:max-w-xs">
                        <AppIcon
                            icon={MagnifyingGlass}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint text-xs pointer-events-none"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t("profile.searchFriends")}
                            className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-surface text-text placeholder:text-text-faint text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label={t("common.clear", { defaultValue: "Xóa" })}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-faint hover:text-text cursor-pointer"
                            >
                                <AppIcon icon={X} className="text-xs" />
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Friends List */}
            {activeSubTab === "list" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                    {visibleFriends.length > 0 ? (
                        visibleFriends.map((f, idx) => {
                            const routeParam = resolveProfileParam(f.handle, undefined, f.userId);
                            const isSelfCard = Boolean(currentUserId && (f.userId === currentUserId || f.id === currentUserId));
                            return (
                                <div
                                    key={f.friendshipId || f.userId || f.id || `${f.name}-${idx}`}
                                    className="bg-surface hover:bg-surface-hover/50 rounded-2xl p-4 transition-colors flex items-center justify-between gap-3"
                                >
                                    <div
                                        onClick={() => {
                                            if (routeParam) {
                                                navigate({
                                                    to: "/profile/$userId",
                                                    params: { userId: routeParam },
                                                });
                                            }
                                        }}
                                        className={`flex items-center gap-3 min-w-0 group flex-1 ${routeParam ? "cursor-pointer" : "cursor-default"}`}
                                    >
                                        <div className="relative shrink-0">
                                            <UserAvatar
                                                src={f.logo || f.avatar}
                                                name={f.name || f.handle || t("profile.defaultGamerName")}
                                                className="w-12 h-12 rounded-full object-cover"
                                                textClassName="text-base font-bold"
                                            />
                                            <span
                                                className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full ring-2 ring-surface ${getStatusDotClass(f.status)}`}
                                                title={
                                                    f.status === "online"
                                                        ? t("profile.statusOnline")
                                                        : f.status === "in-game"
                                                        ? t("profile.statusInGame")
                                                        : t("profile.statusOffline")
                                                }
                                            />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <h4 className="font-bold text-text text-sm leading-tight truncate group-hover:text-primary transition-colors">
                                                {f.name}
                                            </h4>
                                            <span className="text-xs text-text-faint truncate mt-0.5">
                                                {f.handle || `@${f.name}`}
                                            </span>
                                            <span className="text-xs text-text-muted truncate mt-0.5">
                                                {f.game ||
                                                    (f.status === "online"
                                                        ? t("profile.statusOnline")
                                                        : f.status === "in-game"
                                                        ? t("profile.statusInGame")
                                                        : t("profile.statusOffline"))}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {isOwnProfile && f.isFriend ? (
                                            <FriendCardMenu
                                                isFriend={f.isFriend}
                                                isActionLoading={isActionLoading}
                                                onUnfriend={() => onToggleFriend(f)}
                                                onBlock={() => onBlockFriend(f)}
                                                t={t}
                                            />
                                        ) : isSelfCard ? (
                                            <span className="py-1 px-2.5 rounded-xl bg-surface-inner text-text-muted text-[11px] font-semibold">
                                                {t("profile.youLabel", { defaultValue: "Bạn" })}
                                            </span>
                                        ) : f.isFriend ? (
                                            <span className="py-1.5 px-3 rounded-xl bg-success-500/15 text-success-400 text-xs font-semibold flex items-center gap-1.5">
                                                <AppIcon icon={UserCheck} />
                                                <span>{t("profile.friendAdded")}</span>
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={isActionLoading}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onToggleFriend(f);
                                                }}
                                                className="py-1.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white"
                                            >
                                                <AppIcon icon={UserPlus} />
                                                <span>{t("profile.addFriend")}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="col-span-full bg-surface rounded-2xl p-12 text-center text-text-muted text-xs flex flex-col items-center gap-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-xl">
                                <AppIcon icon={search.trim() ? MagnifyingGlass : Users} />
                            </div>
                            <span className="text-sm font-bold text-text">
                                {search.trim()
                                    ? t("profile.noFriendsMatched", {
                                          query: search.trim(),
                                          defaultValue: `Không tìm thấy bạn bè khớp "${search.trim()}"`,
                                      })
                                    : t("profile.noFriendsFound")}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Incoming Requests */}
            {activeSubTab === "requests" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                    {requests.length > 0 ? (
                        requests.map((req) => (
                            <div
                                key={req.id}
                                className="bg-surface rounded-2xl p-4 flex items-center justify-between gap-3"
                            >
                                <div
                                    onClick={() => {
                                        const routeParam = resolveProfileParam(req.handle, req.username, req.userId);
                                        if (routeParam) {
                                            navigate({
                                                to: "/profile/$userId",
                                                params: { userId: routeParam },
                                            });
                                        }
                                    }}
                                    className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1"
                                >
                                    <UserAvatar
                                        src={req.logo || req.avatar}
                                        name={req.name || req.username || t("profile.defaultGamerName")}
                                        className="w-12 h-12 rounded-full object-cover shrink-0"
                                        textClassName="text-base font-bold"
                                    />
                                    <div className="flex flex-col min-w-0">
                                        <h4 className="font-bold text-text text-sm leading-tight truncate group-hover:text-primary transition-colors">
                                            {req.name}
                                        </h4>
                                        {(req.handle || req.username) && (
                                            <span className="text-xs text-text-faint truncate mt-0.5">
                                                {req.handle ? req.handle : `@${req.username}`}
                                            </span>
                                        )}
                                        <span className="text-xs text-text-muted truncate mt-0.5">{req.time}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        disabled={isActionLoading}
                                        onClick={() => onAcceptRequest(req)}
                                        className="py-1.5 px-3 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                        title={t("profile.accept")}
                                    >
                                        <AppIcon icon={Check} className="text-[11px]" />
                                        <span>{t("profile.accept")}</span>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isActionLoading}
                                        onClick={() => onDeclineRequest(req.id)}
                                        className="py-1.5 px-3 rounded-xl bg-surface-inner hover:bg-surface-hover disabled:opacity-50 text-text-muted hover:text-text text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                                        title={t("profile.decline")}
                                    >
                                        <AppIcon icon={X} className="text-[11px]" />
                                        <span>{t("profile.decline")}</span>
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full bg-surface rounded-2xl p-12 text-center text-text-muted text-xs flex flex-col items-center gap-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-xl">
                                <AppIcon icon={UserPlus} />
                            </div>
                            <span className="text-sm font-bold text-text">{t("profile.noFriendRequests")}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Outgoing Requests */}
            {activeSubTab === "outgoing" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                    {outgoingRequests.length > 0 ? (
                        outgoingRequests.map((req) => (
                            <div
                                key={req.id}
                                className="bg-surface rounded-2xl p-4 flex items-center justify-between gap-3"
                            >
                                <div
                                    onClick={() => {
                                        const routeParam = resolveProfileParam(req.handle, req.username, req.userId);
                                        if (routeParam) {
                                            navigate({
                                                to: "/profile/$userId",
                                                params: { userId: routeParam },
                                            });
                                        }
                                    }}
                                    className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1"
                                >
                                    <UserAvatar
                                        src={req.logo || req.avatar}
                                        name={req.name || req.username || t("profile.defaultGamerName")}
                                        className="w-12 h-12 rounded-full object-cover shrink-0"
                                        textClassName="text-base font-bold"
                                    />
                                    <div className="flex flex-col min-w-0">
                                        <h4 className="font-bold text-text text-sm leading-tight truncate group-hover:text-primary transition-colors">
                                            {req.name}
                                        </h4>
                                        {(req.handle || req.username) && (
                                            <span className="text-xs text-text-faint truncate mt-0.5">
                                                {req.handle ? req.handle : `@${req.username}`}
                                            </span>
                                        )}
                                        <span className="text-xs text-text-muted truncate mt-0.5">{req.time}</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={isActionLoading}
                                    onClick={() => onCancelOutgoingRequest?.(req.id)}
                                    className="shrink-0 py-1.5 px-3 rounded-xl bg-surface-inner hover:bg-surface-hover disabled:opacity-50 text-text text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    <AppIcon icon={X} className="text-[11px]" />
                                    <span>{t("profile.cancelFriendRequest", { defaultValue: "Hủy lời mời" })}</span>
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full bg-surface rounded-2xl p-12 text-center text-text-muted text-xs flex flex-col items-center gap-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-xl">
                                <AppIcon icon={PaperPlaneRight} />
                            </div>
                            <span className="text-sm font-bold text-text">
                                {t("profile.noOutgoingRequests", { defaultValue: "Không có lời mời nào đã gửi" })}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Blocked Users */}
            {activeSubTab === "blocked" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                    {blockedUsers.length > 0 ? (
                        blockedUsers.map((b, idx) => (
                            <div
                                key={b.id || idx}
                                className="bg-surface rounded-2xl p-4 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <UserAvatar
                                        src={b.logo || b.avatar}
                                        name={b.name || b.handle || t("profile.defaultUserName")}
                                        className="w-12 h-12 rounded-full object-cover grayscale opacity-70 shrink-0"
                                        textClassName="text-base font-bold"
                                    />
                                    <div className="flex flex-col min-w-0">
                                        <h4 className="font-bold text-text text-sm leading-tight truncate">{b.name}</h4>
                                        <span className="text-xs text-text-faint truncate mt-0.5">
                                            {b.handle || `@${b.name}`}
                                        </span>
                                        <span className="text-xs font-medium text-accent-400 truncate mt-0.5">
                                            {t("profile.blockedLabel")}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={isActionLoading}
                                    onClick={() => onUnblockUser?.(b)}
                                    className="shrink-0 py-1.5 px-3 rounded-xl bg-surface-inner hover:bg-surface-hover disabled:opacity-50 text-text text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    <AppIcon icon={Prohibit} className="text-[11px]" />
                                    <span>{t("profile.unblock")}</span>
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full bg-surface rounded-2xl p-12 text-center text-text-muted text-xs flex flex-col items-center gap-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-xl">
                                <AppIcon icon={Prohibit} />
                            </div>
                            <span className="text-sm font-bold text-text">{t("profile.noBlockedUsers")}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
