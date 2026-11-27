import { Clock, UserCheck, UserPlus } from "@phosphor-icons/react";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import type { SearchUser } from "../../types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

interface SearchUsersSectionProps {
    users: SearchUser[];
    showViewAll: boolean;
    totalUsers: number;
    onViewAll: () => void;
    onOpenProfile: (profileParam: string) => void;
    onToggleFriend: (user: SearchUser) => void;
    t: TranslateFn;
}

export function SearchUsersSection({
    users,
    showViewAll,
    totalUsers,
    onViewAll,
    onOpenProfile,
    onToggleFriend,
    t,
}: SearchUsersSectionProps) {
    if (users.length === 0) return null;

    return (
        <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {t("search.usersTitle", { defaultValue: "Người dùng" })}
                </h2>
                {showViewAll && (
                    <button
                        type="button"
                        onClick={onViewAll}
                        className="text-xs text-text-muted hover:text-text transition-colors cursor-pointer"
                    >
                        {t("search.viewAllWithCount", {
                            count: totalUsers,
                            defaultValue: `Xem tất cả (${totalUsers})`,
                        })}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {users.map((user) => {
                    const profileParam = user.username ? user.username.replace(/^@/, "") : user.id;
                    return (
                        <div
                            key={user.id}
                            onClick={() => onOpenProfile(profileParam)}
                            className="group flex items-center justify-between p-3 rounded-xl bg-surface hover:bg-surface-hover transition-colors cursor-pointer"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="relative w-10 h-10 shrink-0">
                                    <UserAvatar
                                        src={user.avatarUrl || user.avatar}
                                        name={user.name || user.username}
                                        className="w-10 h-10"
                                        textClassName="text-sm"
                                    />
                                    {user.isOnline && (
                                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" />
                                    )}
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <h3 className="text-xs sm:text-sm font-semibold text-text truncate">{user.name}</h3>
                                        {user.badge && (
                                            <span className="px-1.5 py-0.2 rounded text-[10px] text-text-faint bg-surface-inner">
                                                {user.badge}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[11px] text-text-faint truncate">
                                        <span>{user.username}</span>
                                        {user.favoriteGame && (
                                            <>
                                                <span>·</span>
                                                <span className="truncate">{user.favoriteGame}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleFriend(user);
                                }}
                                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                                    user.isFriend
                                        ? "bg-surface-inner text-text-muted hover:text-rose-400"
                                        : user.isPending
                                          ? "bg-surface-inner text-amber-400/90"
                                          : "bg-surface-inner hover:bg-surface-hover text-text"
                                }`}
                            >
                                {user.isFriend ? (
                                    <UserCheck className="w-3 h-3" />
                                ) : user.isPending ? (
                                    <Clock className="w-3 h-3" />
                                ) : (
                                    <UserPlus className="w-3 h-3" />
                                )}
                                <span className="hidden sm:inline">
                                    {user.isFriend
                                        ? t("search.friend", { defaultValue: "Bạn bè" })
                                        : user.isPending
                                          ? t("search.pendingRequest", { defaultValue: "Đã gửi" })
                                          : t("search.addFriend", { defaultValue: "Kết bạn" })}
                                </span>
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
