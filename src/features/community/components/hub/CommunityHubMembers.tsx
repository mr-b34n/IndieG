import { useTranslation } from "@/shared/hooks/useTranslate";
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { MagnifyingGlass as faSearch, Users as faUsers, Crown as faCrown, Shield as faShieldHalved, X as faXmark, ArrowCounterClockwise as faRotateLeft } from "@phosphor-icons/react";
import { useCommunityMembersQuery, useProfilesListQuery } from "@/shared/api/useQueries";
import { extractMemberList } from "@/shared/api";
import type { ContributorItem } from "./CommunityHubRightRail";

interface MemberItem {
    id: string;
    profileTarget: string;
    name: string;
    handle: string;
    avatar: string;
    role: "Admin" | "Moderator" | "VIP" | "Member";
    points: number;
    joinedDate: string;
    isOnline: boolean;
}

interface CommunityHubMembersProps {
    communityId?: string;
    communityName: string;
    contributors?: ContributorItem[];
}

interface GenericMemberObj {
    userId?: string;
    id?: string;
    role?: string;
    userRole?: string;
    status?: string;
    isOnline?: boolean;
    joinedAt?: string;
    createdAt?: string;
    points?: number;
    displayName?: string;
    name?: string;
    username?: string;
    email?: string;
    avatar?: string;
    avatarUrl?: string;
    user?: {
        id?: string;
        displayName?: string;
        name?: string;
        username?: string;
        avatar?: string;
        avatarUrl?: string;
    };
}

export const CommunityHubMembers = ({
    communityId,
}: CommunityHubMembersProps) => {
    const { t, language } = useTranslation();
    const navigate = useNavigate();
    const dateLocale = language === "vi" ? "vi-VN" : "en-US";
    const [subTab, setSubTab] = useState<"all" | "staff">("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedKeyword, setDebouncedKeyword] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedKeyword(searchQuery.trim());
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Query API endpoint GET /communities/{communityId}/members?keyword=...
    const {
        data: apiMembersData,
        isLoading: isMembersLoading,
        isError: isMembersError,
        refetch: refetchMembers,
    } = useCommunityMembersQuery(communityId || "", {
        keyword: debouncedKeyword || undefined,
    });
    const { data: profilesData } = useProfilesListQuery();

    const profilesMap = useMemo(() => {
        const map = new Map<string, { name?: string; username?: string; avatar?: string }>();
        if (!profilesData) return map;
        const rawProfiles = Array.isArray(profilesData)
            ? profilesData
            : (profilesData as { data?: unknown[]; items?: unknown[] })?.data ||
              (profilesData as { items?: unknown[] })?.items ||
              [];
        for (const p of rawProfiles as Record<string, unknown>[]) {
            const uid = String(p.id || p.userId || "");
            if (uid) {
                map.set(uid, {
                    name: String(p.displayName || p.name || p.username || ""),
                    username: String(p.username || p.name || ""),
                    avatar: String(p.avatarUrl || p.avatar || ""),
                });
            }
        }
        return map;
    }, [profilesData]);

    const apiMappedMembers: MemberItem[] = useMemo(() => {
        const extracted = extractMemberList(apiMembersData);
        if (!extracted.length) return [];

        return extracted.map((m: GenericMemberObj, idx) => {
            let roleLabel: MemberItem["role"] = "Member";
            const roleLower = String(m.role || m.userRole || "").toLowerCase();
            if (roleLower === "owner" || roleLower === "admin") roleLabel = "Admin";
            else if (roleLower === "moderator" || roleLower === "mod") roleLabel = "Moderator";

            const uid = String(m.userId || m.id || m.user?.id || "");
            const profile = uid ? profilesMap.get(uid) : undefined;

            const name =
                m.user?.displayName ||
                m.user?.name ||
                m.user?.username ||
                m.displayName ||
                m.name ||
                m.username ||
                profile?.name ||
                m.email ||
                (uid ? t("hub.memberWithId", { id: uid.slice(0, 6) }) : t("hub.memberNumber", { num: idx + 1 }));

            const realUsername = m.user?.username || m.username || profile?.username;
            const handleRaw =
                realUsername ||
                m.user?.name ||
                m.name ||
                uid ||
                `user_${idx}`;
            const handle = String(handleRaw).startsWith("@") ? String(handleRaw) : `@${handleRaw}`;
            const profileTarget = realUsername
                ? String(realUsername).replace(/^@/, "")
                : uid;

            const avatar =
                m.user?.avatar ||
                m.user?.avatarUrl ||
                m.avatar ||
                m.avatarUrl ||
                profile?.avatar ||
                "";

            const rawJoinDate = m.joinedAt || m.createdAt;
            const parsedDate = rawJoinDate ? new Date(rawJoinDate) : null;
            const joinedDate =
                parsedDate && !Number.isNaN(parsedDate.getTime())
                    ? parsedDate.toLocaleDateString(dateLocale)
                    : "";

            return {
                id: uid || String(idx),
                profileTarget,
                name: String(name),
                handle,
                avatar,
                role: roleLabel,
                points: typeof m.points === "number" ? m.points : 0,
                joinedDate,
                isOnline: m.isOnline === true,
            };
        });
    }, [apiMembersData, profilesMap, t, dateLocale]);

    const displayMembers = useMemo(() => {
        return [...apiMappedMembers].sort((a, b) => {
            const priorityA = a.role === "Admin" ? 1 : a.role === "Moderator" ? 2 : 3;
            const priorityB = b.role === "Admin" ? 1 : b.role === "Moderator" ? 2 : 3;
            return priorityA - priorityB;
        });
    }, [apiMappedMembers]);

    const staffCount = useMemo(
        () => displayMembers.filter((m) => m.role === "Admin" || m.role === "Moderator").length,
        [displayMembers]
    );

    const filteredMembers = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return displayMembers.filter((m) => {
            const matchesSearch =
                !query ||
                m.name.toLowerCase().includes(query) ||
                m.handle.toLowerCase().includes(query);
            if (!matchesSearch) return false;
            if (subTab === "staff") return m.role === "Admin" || m.role === "Moderator";
            return true;
        });
    }, [displayMembers, searchQuery, subTab]);

    const handleOpenProfile = (target: string) => {
        if (!target) return;
        navigate({
            to: "/profile/$userId",
            params: { userId: target },
        });
    };

    const getRoleBadge = (role: MemberItem["role"]) => {
        switch (role) {
            case "Admin":
                return (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/25 text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1">
                        <FontAwesomeIcon icon={faCrown} className="text-[10px]" />
                        <span>{t("hub.roleAdmin")}</span>
                    </span>
                );
            case "Moderator":
                return (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/25 text-primary text-[11px] font-semibold inline-flex items-center gap-1">
                        <FontAwesomeIcon icon={faShieldHalved} className="text-[10px]" />
                        <span>{t("hub.roleMod")}</span>
                    </span>
                );
            case "VIP":
                return (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-400 text-[11px] font-semibold">
                        {t("hub.roleVip")}
                    </span>
                );
            default:
                return (
                    <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border/60 text-text-muted text-[11px] font-medium">
                        {t("hub.roleMember")}
                    </span>
                );
        }
    };

    return (
        <div className="w-full flex flex-col gap-4 select-none">
            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-3">
                <div className="inline-flex items-center p-0.5 bg-surface-inner border border-border/60 rounded-lg gap-0.5 self-start">
                    <button
                        type="button"
                        onClick={() => setSubTab("all")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer select-none ${
                            subTab === "all"
                                ? "bg-surface text-text shadow-xs"
                                : "text-text-muted hover:text-text"
                        }`}
                    >
                        <FontAwesomeIcon icon={faUsers} className="text-xs" />
                        <span>{t("hub.communityhubmembers_31")}</span>
                        {displayMembers.length > 0 && (
                            <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                                    subTab === "all"
                                        ? "bg-surface-hover text-text"
                                        : "bg-surface-hover/70 text-text-muted"
                                }`}
                            >
                                {displayMembers.length}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setSubTab("staff")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer select-none ${
                            subTab === "staff"
                                ? "bg-surface text-text shadow-xs"
                                : "text-text-muted hover:text-text"
                        }`}
                    >
                        <FontAwesomeIcon icon={faShieldHalved} className="text-xs" />
                        <span>{t("hub.communityhubmembers_32")}</span>
                        {staffCount > 0 && (
                            <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                                    subTab === "staff"
                                        ? "bg-surface-hover text-text"
                                        : "bg-surface-hover/70 text-text-muted"
                                }`}
                            >
                                {staffCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                    <FontAwesomeIcon
                        icon={faSearch}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint text-xs pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t("hub.communityhubmembers_33")}
                        className="w-full pl-8 pr-8 py-1.5 bg-surface-inner border border-border/60 rounded-lg text-xs font-medium text-text placeholder:text-text-faint focus:outline-none focus:border-primary/70 transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            aria-label={t("hub.clearSearch")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint hover:text-text cursor-pointer transition-colors"
                        >
                            <FontAwesomeIcon icon={faXmark} className="text-xs" />
                        </button>
                    )}
                </div>
            </div>

            {/* View Render */}
            {isMembersLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-fade-in">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                            key={`member-skel-${idx}`}
                            className="p-3.5 rounded-xl bg-surface-inner/60 border border-border/40 flex items-center justify-between gap-3"
                        >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                                    <Skeleton className="h-3.5 w-28 rounded-md" />
                                    <Skeleton className="h-3 w-20 rounded-md" />
                                </div>
                            </div>
                            <Skeleton className="h-5 w-16 rounded-full shrink-0" />
                        </div>
                    ))}
                </div>
            ) : isMembersError ? (
                <div className="w-full py-12 px-6 flex flex-col items-center justify-center text-center gap-3 bg-surface-inner/40 rounded-2xl border border-border/50">
                    <div className="w-11 h-11 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint">
                        <FontAwesomeIcon icon={faUsers} className="text-lg opacity-60" />
                    </div>
                    <span className="text-xs font-medium text-text-muted">
                        {t("community.loadError", { defaultValue: "Không thể tải danh sách thành viên." })}
                    </span>
                    <button
                        type="button"
                        onClick={() => void refetchMembers()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-border/60 text-xs font-semibold text-text cursor-pointer transition-colors"
                    >
                        <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                        <span>{t("common.retry", { defaultValue: "Thử lại" })}</span>
                    </button>
                </div>
            ) : filteredMembers.length === 0 ? (
                <div className="w-full py-14 px-6 flex flex-col items-center justify-center text-center gap-2.5 bg-surface-inner/40 rounded-2xl border border-border/50">
                    <div className="w-11 h-11 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint">
                        <FontAwesomeIcon icon={faUsers} className="text-lg opacity-60" />
                    </div>
                    <span className="text-xs font-medium text-text-muted">
                        {t("hub.communityhubmembers_34")}
                    </span>
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            className="mt-1 px-3 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-border/60 text-xs font-semibold text-text cursor-pointer transition-colors"
                        >
                            {t("hub.clearSearch", { defaultValue: "Xóa tìm kiếm" })}
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredMembers.map((member, idx) => {
                        const isClickable = Boolean(member.profileTarget);
                        return (
                            <div
                                key={`${member.id}-${idx}`}
                                role={isClickable ? "button" : undefined}
                                tabIndex={isClickable ? 0 : undefined}
                                onClick={isClickable ? () => handleOpenProfile(member.profileTarget) : undefined}
                                onKeyDown={
                                    isClickable
                                        ? (e) => {
                                              if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                                                  e.preventDefault();
                                                  handleOpenProfile(member.profileTarget);
                                              }
                                          }
                                        : undefined
                                }
                                className={`group p-3.5 rounded-xl bg-surface-inner/60 hover:bg-surface-inner border border-border/40 hover:border-border/80 transition-colors flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
                                    isClickable ? "cursor-pointer" : ""
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative shrink-0">
                                        <UserAvatar
                                            src={member.avatar}
                                            name={member.name || member.handle}
                                            className="w-10 h-10"
                                            textClassName="text-sm"
                                        />
                                        {member.isOnline && (
                                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" />
                                        )}
                                    </div>

                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-semibold text-text group-hover:text-primary transition-colors truncate">
                                            {member.name}
                                        </span>
                                        <span className="text-xs text-text-muted truncate">
                                            {member.handle}
                                        </span>
                                        {member.joinedDate && (
                                            <span className="text-[11px] text-text-faint pt-0.5 truncate">
                                                {t("hub.communityhubmembers_35")} {member.joinedDate}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-1 shrink-0">
                                    {getRoleBadge(member.role)}
                                    {member.points > 0 && (
                                        <span className="text-[11px] font-medium text-text-faint tabular-nums">
                                            {member.points} {t("hub.pointsSuffix")}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
