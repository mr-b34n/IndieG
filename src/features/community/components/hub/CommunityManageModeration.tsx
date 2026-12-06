import { useTranslation } from "@/shared/hooks/useTranslate";
import { useState, useMemo } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { Check as faCheck, X as faXmark, UserPlus as faUserPlus, CheckCircle as faCircleCheck } from "@phosphor-icons/react";
import {
    useCommunityMembersQuery,
    usePendingMembersQuery,
    useProfilesListQuery,
    useApproveJoinRequestMutation,
    useRejectJoinRequestMutation,
    useChangeMemberRoleMutation,
    useReportsQuery,
    useCommunityModerationLogsQuery,
} from "@/shared/api/useQueries";
import { extractMemberList, extractReportList } from "@/shared/api";
import type { CommunityMemberDto, ReportDto } from "@/shared/api/types";
import { useTimedToast } from "../../utils/communityHelpers";

interface JoinRequestItem {
    id: string;
    username: string;
    handle: string;
    avatar: string;
    note: string;
    playtime: string;
    appliedAt: string;
    status: "pending" | "approved" | "rejected";
}

interface ReportItem {
    id: string;
    targetType: "post" | "comment" | "user";
    targetTitle: string;
    targetExcerpt: string;
    authorName: string;
    authorHandle: string;
    reporterName: string;
    reason: string;
    createdAt: string;
    status: "pending" | "resolved" | "dismissed";
}

interface ModHistoryItem {
    id: string;
    actor: string;
    action: string;
    target: string;
    timestamp: string;
    reason?: string;
}

interface ModeratorItem {
    id: string;
    name: string;
    handle: string;
    avatar: string;
    role: "Owner" | "Moderator";
    assignedAt: string;
    actionsCount: number;
}

interface CommunityManageModerationProps {
    communityId?: string;
    communityName: string;
    initialTab?: "queue" | "requests" | "history" | "moderators";
    onNavigateRules: () => void;
    onNavigateReports?: () => void;
    userRole?: "owner" | "admin" | "moderator" | "member";
}

export const CommunityManageModeration = ({
    communityId,
    initialTab = "queue",
    onNavigateReports,
    userRole = "owner",
}: CommunityManageModerationProps) => {
    const { t, language } = useTranslation();
    const dateLocale = language === "vi" ? "vi-VN" : "en-US";
    const [subTabOverride, setSubTabOverride] = useState<"queue" | "requests" | "moderators" | "history" | null>(null);
    const [prevInitialTab, setPrevInitialTab] = useState(initialTab);

    if (prevInitialTab !== initialTab) {
        setPrevInitialTab(initialTab);
        setSubTabOverride(null);
    }

    const subTab = subTabOverride || initialTab;
    const { message: toastMessage, showToast, clearToast } = useTimedToast(3500);

    const isOwner = userRole === "owner" || userRole === "admin";

    // 1. Pending Join Requests Query & Mutations
    const { data: pendingMembersData, refetch: refetchPending } = usePendingMembersQuery(communityId || "");
    const { data: profilesData } = useProfilesListQuery();
    const approveMutation = useApproveJoinRequestMutation();
    const rejectMutation = useRejectJoinRequestMutation();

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

    const joinRequests: JoinRequestItem[] = useMemo(() => {
        const items: CommunityMemberDto[] = extractMemberList(pendingMembersData);
        return items.map((m) => {
            const profile = profilesMap.get(m.userId);
            const username = m.user?.name || m.user?.displayName || m.user?.username || profile?.name || (m.userId ? t("hub.memberWithId", { id: m.userId.slice(0, 6) }) : t("hub.memberFallback"));
            const handleRaw = m.user?.username || m.user?.name || profile?.username || m.userId;
            const handle = handleRaw ? (String(handleRaw).startsWith("@") ? String(handleRaw) : `@${handleRaw}`) : `@${m.userId.slice(0, 6)}`;
            const avatar = m.user?.avatarUrl || m.user?.avatar || profile?.avatar || "";

            return {
                id: m.userId,
                username,
                handle,
                avatar,
                note: t('hub.communitymanagemoderation_82'),
                playtime: "—",
                appliedAt: m.joinedAt ? new Date(m.joinedAt).toLocaleDateString(dateLocale) : (t('hub.communitymanagemoderation_83')),
                status: "pending" as const,
            };
        });
    }, [pendingMembersData, profilesMap, t, dateLocale]);

    const handleApproveRequest = async (id: string, name: string) => {
        try {
            await approveMutation.mutateAsync({ communityId: communityId || "", memberId: id });
            refetchPending();
            showToast(t("hub.toastApprovedJoin", { name }));
        } catch {
            showToast(t("hub.toastApproveJoinFailed", { name }));
        }
    };

    const handleRejectRequest = async (id: string, name: string) => {
        try {
            await rejectMutation.mutateAsync({ communityId: communityId || "", memberId: id });
            refetchPending();
            showToast(t("hub.toastRejectedJoin", { name }));
        } catch {
            showToast(t("hub.toastRejectJoinFailed", { name }));
        }
    };

    // 2. Reports Query & Mutations (scoped to current community)
    const { data: reportsData } = useReportsQuery(
        (communityId ? { communityId } : undefined) as Parameters<typeof useReportsQuery>[0],
        { enabled: Boolean(communityId) }
    );

    const reports: ReportItem[] = useMemo(() => {
        const items: ReportDto[] = extractReportList(reportsData);
        const scopedItems = communityId
            ? items.filter((r) => !r.communityId || r.communityId === communityId)
            : items;
        return scopedItems.map((r) => {
            const raw = r as ReportDto & {
                post?: { title?: string; content?: string; authorId?: string; author?: { name?: string; username?: string } };
                comment?: { content?: string; authorId?: string; author?: { name?: string; username?: string } };
                targetAuthor?: { name?: string; username?: string };
                targetUser?: { name?: string; username?: string };
            };
            const reporterProfile = r.reporterId ? profilesMap.get(r.reporterId) : undefined;
            const reporterHandle = r.reporter?.username
                ? `@${r.reporter.username}`
                : reporterProfile?.username
                ? `@${reporterProfile.username}`
                : r.reporter?.name || reporterProfile?.name || (r.reporterId ? `@user_${r.reporterId.slice(0, 6)}` : t("hub.reporterFallback"));

            const contentAuthorObj = raw.post?.author || raw.comment?.author || raw.targetAuthor || raw.targetUser;
            const contentAuthorId = raw.post?.authorId || raw.comment?.authorId || ((r.targetType as string) === "user" ? r.targetId : undefined);
            const contentAuthorProfile = contentAuthorId ? profilesMap.get(contentAuthorId) : undefined;
            const authorName =
                contentAuthorObj?.name ||
                contentAuthorObj?.username ||
                contentAuthorProfile?.name ||
                contentAuthorProfile?.username ||
                (contentAuthorId ? t("hub.userWithId", { id: contentAuthorId.slice(0, 6) }) : t("hub.unknownAuthor", { defaultValue: "Unknown" }));
            const authorHandle = contentAuthorObj?.username
                ? `@${contentAuthorObj.username}`
                : contentAuthorProfile?.username
                ? `@${contentAuthorProfile.username}`
                : authorName;

            const targetType = (r.targetType || (r.postId ? "post" : r.commentId ? "comment" : "user")) as "post" | "comment" | "user";
            const targetTitle =
                r.post?.title ||
                (targetType === "user"
                    ? t("hub.reportedUserTitle", { target: r.targetId || t("hub.accountFallback") })
                    : r.postId
                    ? t("hub.postNumber", { id: r.postId.slice(0, 8) })
                    : t("hub.commentNumber", { id: (r.commentId || r.id).slice(0, 8) }));
            const targetExcerpt =
                r.post?.content?.slice(0, 120) ||
                r.comment?.content?.slice(0, 120) ||
                r.reason ||
                (t('hub.communitymanagemoderation_84'));
            const status = (
                r.status === "resolved" ? "resolved" : r.status === "dismissed" ? "dismissed" : "pending"
            ) as "pending" | "resolved" | "dismissed";

            return {
                id: r.id,
                targetType,
                targetTitle,
                targetExcerpt,
                authorName,
                authorHandle,
                reporterName: reporterHandle,
                reason: r.reason || (t('hub.communitymanagemoderation_85')),
                createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString(dateLocale, { hour: '2-digit', minute: '2-digit' }) : (t('hub.communitymanagemoderation_86')),
                status,
            };
        });
    }, [reportsData, profilesMap, dateLocale, communityId, t]);

    // 3. Moderators Team Query & Real Role Mutations
    const { data: allMembersData, refetch: refetchMembers } = useCommunityMembersQuery(communityId || "");
    const changeRoleMutation = useChangeMemberRoleMutation();

    const promotableMembers = useMemo(() => {
        const items: CommunityMemberDto[] = extractMemberList(allMembersData);
        return items
            .filter((m) => m.role !== "owner" && m.role !== "moderator" && m.status !== "banned" && m.status !== "pending")
            .map((m) => {
                const profile = profilesMap.get(m.userId);
                return {
                    id: m.userId,
                    name: m.user?.name || m.user?.displayName || m.user?.username || profile?.name || t("hub.memberWithId", { id: m.userId.slice(0, 6) }),
                    handle: m.user?.username ? `@${m.user.username}` : profile?.username ? `@${profile.username}` : `@${m.userId.slice(0, 6)}`,
                };
            });
    }, [allMembersData, profilesMap, t]);

    const moderators: ModeratorItem[] = useMemo(() => {
        const items: CommunityMemberDto[] = extractMemberList(allMembersData);
        const staff = items.filter((m) => m.role === "owner" || m.role === "moderator");
        return staff.map((m) => {
            const profile = profilesMap.get(m.userId);
            return {
                id: m.userId,
                name: m.user?.name || m.user?.displayName || m.user?.username || profile?.name || t("hub.memberWithId", { id: m.userId.slice(0, 6) }),
                handle: m.user?.username ? `@${m.user.username}` : m.user?.name ? `@${m.user.name}` : profile?.username ? `@${profile.username}` : `@${m.userId.slice(0, 6)}`,
                avatar: m.user?.avatar || m.user?.avatarUrl || profile?.avatar || "",
                role: m.role === "owner" ? ("Owner" as const) : ("Moderator" as const),
                assignedAt: m.joinedAt ? new Date(m.joinedAt).toLocaleDateString(dateLocale) : "2026",
                actionsCount: 0,
            };
        });
    }, [allMembersData, profilesMap, t, dateLocale]);

    const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);
    const [promoteCandidateId, setPromoteCandidateId] = useState("");

    const handleDemoteModerator = async (id: string, name: string) => {
        if (!isOwner) {
            showToast(t('hub.communitymanagemoderation_90'));
            return;
        }
        if (!communityId) return;
        if (!window.confirm(t("hub.confirmDemoteMod", { name }))) {
            return;
        }
        try {
            await changeRoleMutation.mutateAsync({ communityId, memberId: id, role: "member" });
            await refetchMembers();
            showToast(t("hub.toastDemotedMod", { name }));
        } catch {
            showToast(t("hub.toastDemoteModFailed", { name }));
        }
    };

    const handlePromoteCandidate = async () => {
        if (!isOwner) {
            showToast(t('hub.communitymanagemoderation_91'));
            return;
        }
        if (!communityId || !promoteCandidateId) return;
        const target = promotableMembers.find((m) => m.id === promoteCandidateId);
        try {
            await changeRoleMutation.mutateAsync({ communityId, memberId: promoteCandidateId, role: "moderator" });
            await refetchMembers();
            setPromoteCandidateId("");
            setIsPromoteModalOpen(false);
            showToast(t("hub.toastPromotedMod", { name: target?.name || t("hub.memberFallback") }));
        } catch {
            showToast(t("hub.toastPromoteModFailed"));
        }
    };

    // 4. Moderation History Audit Log (from /communities/:id/members/moderation-logs)
    const { data: logsResponse } = useCommunityModerationLogsQuery(communityId || "");
    const modHistory: ModHistoryItem[] = useMemo(() => {
        if (!logsResponse?.data) return [];
        return logsResponse.data.map((log) => ({
            id: log.id,
            actor: log.moderatorId ? t("hub.modWithId", { id: log.moderatorId.slice(0, 6) }) : t("hub.communitymanagemoderation_122"),
            action: log.action,
            target: log.targetUserId ? `@${log.targetUserId.slice(0, 8)}` : (log.targetPostId ? t("hub.postNumber", { id: log.targetPostId }) : ""),
            reason: log.reason,
            timestamp: new Date(log.createdAt).toLocaleDateString(dateLocale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
        }));
    }, [logsResponse, t, dateLocale]);

    const pendingRequestsCount = joinRequests.filter((r) => r.status === "pending").length;

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in text-text select-none">
            {/* Toast Feedback */}
            {toastMessage && (
                <div className="p-3 bg-primary/10 border border-primary/40 rounded-[6px] text-xs font-semibold text-primary flex items-center justify-between animate-fade-in shadow-sm">
                    <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faCircleCheck} className="text-sm" />
                        <span>{toastMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={clearToast}
                        className="text-text-muted hover:text-text cursor-pointer"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>
            )}



            {/* Subtabs Bar */}
            <div className="flex items-center gap-4 text-xs font-bold border-b border-divider-primary/40 pb-2">
                <button
                    type="button"
                    onClick={() => setSubTabOverride("queue")}
                    className={`flex items-center gap-2 pb-2 -mb-2 border-b-2 transition-colors cursor-pointer ${
                        subTab === "queue"
                            ? "border-primary text-text"
                            : "border-transparent text-text-muted hover:text-text"
                    }`}
                >
                    <span className="uppercase tracking-wider">{t("hub.modTabQueue")}</span>
                    {(pendingRequestsCount > 0 || (reports && reports.filter(r => r.status === 'pending').length > 0)) && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${subTab === "queue" ? "bg-primary/20 text-primary" : "bg-rose-500/10 text-rose-500"}`}>
                            {pendingRequestsCount + (reports ? reports.filter(r => r.status === 'pending').length : 0)}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => setSubTabOverride("requests")}
                    className={`flex items-center gap-2 pb-2 -mb-2 border-b-2 transition-colors cursor-pointer ${
                        subTab === "requests"
                            ? "border-primary text-text"
                            : "border-transparent text-text-muted hover:text-text"
                    }`}
                >
                    <span className="uppercase tracking-wider">{t("hub.communitymanagemoderation_94")}</span>
                    {pendingRequestsCount > 0 && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${subTab === "requests" ? "bg-primary/20 text-primary" : "bg-surface-inner text-text-faint"}`}>
                            {pendingRequestsCount}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    onClick={() => setSubTabOverride("moderators")}
                    className={`flex items-center gap-2 pb-2 -mb-2 border-b-2 transition-colors cursor-pointer ${
                        subTab === "moderators"
                            ? "border-primary text-text"
                            : "border-transparent text-text-muted hover:text-text"
                    }`}
                >
                    <span className="uppercase tracking-wider">{t("hub.communitymanagemoderation_96")}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setSubTabOverride("history")}
                    className={`flex items-center gap-2 pb-2 -mb-2 border-b-2 transition-colors cursor-pointer ${
                        subTab === "history"
                            ? "border-primary text-text"
                            : "border-transparent text-text-muted hover:text-text"
                    }`}
                >
                    <span className="uppercase tracking-wider">{t("hub.auditLog")}</span>
                </button>
            </div>

            {/* TAB CONTENT 0: QUEUE */}
            {subTab === "queue" && (
                <div className="flex flex-col gap-6 animate-fade-in">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-sm font-bold text-text uppercase tracking-wider">
                            {t("hub.modQueueTitle")}
                        </h2>
                        <p className="text-xs text-text-muted">
                            {t("hub.itemsNeedAttention", { count: pendingRequestsCount + (reports ? reports.filter(r => r.status === 'pending').length : 0) })}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3">
                        <h3 className="text-xs font-bold text-text-faint uppercase tracking-wider mb-1">
                            {t("hub.pendingReportsTitle")}
                        </h3>
                        {reports && reports.filter(r => r.status === 'pending').length > 0 ? (
                            reports.filter(r => r.status === 'pending').slice(0, 3).map((report) => (
                                <div key={report.id} className="p-3 bg-surface border border-divider-primary/30 rounded-lg flex flex-col gap-2">
                                    <div className="flex justify-between items-center text-[10px] font-mono text-text-faint">
                                        <span className="uppercase text-amber-500 font-bold">
                                            {t("hub.reportedTarget", { type: report.targetType })}
                                        </span>
                                        <span>{report.createdAt}</span>
                                    </div>
                                    <p className="text-xs text-text line-clamp-2">"{report.targetExcerpt}"</p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (onNavigateReports) {
                                                onNavigateReports();
                                            }
                                        }}
                                        className="text-xs font-bold text-primary self-start hover:underline mt-1 cursor-pointer"
                                    >
                                        {t("hub.reviewReportArrow")}
                                    </button>
                                </div>
                            ))
                        ) : (
                            <p className="text-xs text-text-muted">{t("hub.noPendingReports")}</p>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                        <h3 className="text-xs font-bold text-text-faint uppercase tracking-wider mb-1">
                            {t("hub.communitymanagemoderation_94")}
                        </h3>
                        {pendingRequestsCount > 0 ? (
                            <p className="text-xs text-text-muted">
                                {t("hub.usersWaitingToJoin", { count: pendingRequestsCount })}{" "}
                                <button onClick={() => setSubTabOverride("requests")} className="text-primary font-bold hover:underline">
                                    {t("hub.reviewRequestsArrow")}
                                </button>
                            </p>
                        ) : (
                            <p className="text-xs text-text-muted">{t("hub.communitymanagemoderation_100")}</p>
                        )}
                    </div>
                </div>
            )}

            {/* TAB CONTENT 1: JOIN REQUESTS */}
            {subTab === "requests" && (
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between text-xs text-text-muted px-1">
                        <span>{joinRequests.filter((r) => r.status === "pending").length} {t('hub.communitymanagemoderation_98')}</span>
                        <span className="text-text-faint text-[11px]">{t('hub.communitymanagemoderation_99')}</span>
                    </div>

                    {joinRequests.length === 0 ? (
                        <div className="p-8 text-center bg-surface-inner/40 rounded-[6px] border border-divider-primary/40">
                            <p className="text-xs text-text-muted">{t('hub.communitymanagemoderation_100')}</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-divider-primary/30 border border-divider-primary/50 bg-surface-inner/40 rounded-[6px] overflow-hidden">
                            {joinRequests.map((req) => (
                                <div
                                    key={req.id}
                                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-hover/30 transition-colors"
                                >
                                    <div className="flex items-start gap-3 min-w-0">
                                        <UserAvatar
                                            src={req.avatar}
                                            name={req.username || req.handle}
                                            className="w-9 h-9"
                                            textClassName="text-xs"
                                        />
                                        <div className="flex flex-col min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-bold text-text truncate">
                                                    {req.username}
                                                </span>
                                                <span className="text-[11px] font-mono text-text-muted">
                                                    {req.handle}
                                                </span>
                                                <span className="px-1.5 py-0.2 rounded bg-surface border border-divider-primary text-[10px] font-mono text-text-muted">
                                                    {req.playtime}
                                                </span>
                                                <span className="text-text-faint text-[10px] font-mono">
                                                    · {req.appliedAt}
                                                </span>
                                            </div>

                                            <p className="text-xs text-text-muted mt-1 italic">
                                                "{req.note}"
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                        {req.status === "pending" ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRejectRequest(req.id, req.username)}
                                                    className="px-2.5 py-1.5 rounded-[4px] bg-surface hover:bg-rose-500/10 hover:border-rose-500/40 border border-divider-primary text-xs font-semibold text-rose-400 transition-colors cursor-pointer flex items-center gap-1.5"
                                                >
                                                    <FontAwesomeIcon icon={faXmark} className="text-xs" />
                                                    <span>{t('hub.communitymanagemoderation_101')}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleApproveRequest(req.id, req.username)}
                                                    className="px-3 py-1.5 rounded-[4px] bg-primary hover:bg-primary/90 text-xs font-bold text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                                                >
                                                    <FontAwesomeIcon icon={faCheck} className="text-xs" />
                                                    <span>{t('hub.communitymanagemoderation_102')}</span>
                                                </button>
                                            </>
                                        ) : req.status === "approved" ? (
                                            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1 px-2 py-1 bg-emerald-500/10 rounded">
                                                <FontAwesomeIcon icon={faCheck} className="text-[10px]" />
                                                <span>{t('hub.communitymanagemoderation_103')}</span>
                                            </span>
                                        ) : (
                                            <span className="text-xs font-mono font-bold text-text-faint flex items-center gap-1 px-2 py-1 bg-surface-hover rounded">
                                                <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
                                                <span>{t('hub.communitymanagemoderation_104')}</span>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT 3: MODERATORS TEAM */}
            {subTab === "moderators" && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-text">
                                {t("hub.communityModeratorsHeading", { count: moderators.length })}
                            </span>
                            <p className="text-xs text-text-muted mt-0.5">
                                {t('hub.communitymanagemoderation_118')}
                            </p>
                        </div>

                        {isOwner && (
                            <button
                                type="button"
                                onClick={() => setIsPromoteModalOpen(true)}
                                className="px-3 py-1.5 rounded-[4px] bg-primary hover:bg-primary/90 text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <FontAwesomeIcon icon={faUserPlus} className="text-xs" />
                                <span>{t('hub.communitymanagemoderation_119')}</span>
                            </button>
                        )}
                    </div>

                    {moderators.length === 0 ? (
                        <div className="p-8 text-center bg-surface-inner/40 rounded-[6px] border border-divider-primary/40">
                            <p className="text-xs text-text-muted">{t('hub.communitymanagemoderation_120')}</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-divider-primary/30 border border-divider-primary/50 bg-surface-inner/40 rounded-[6px] overflow-hidden">
                            {moderators.map((mod, idx) => (
                                <div
                                    key={`${mod.id}-${idx}`}
                                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface-hover/30 transition-colors"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <UserAvatar
                                            src={mod.avatar}
                                            name={mod.name || mod.handle}
                                            className="w-9 h-9"
                                            textClassName="text-xs"
                                        />
                                        <div className="flex flex-col min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-text truncate">
                                                    {mod.name}
                                                </span>
                                                <span className="text-[11px] font-mono text-text-muted">
                                                    {mod.handle}
                                                </span>
                                                <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                                                    mod.role === "Owner"
                                                        ? "bg-amber-500/15 border border-amber-500/30 text-amber-400"
                                                        : "bg-primary/15 border border-primary/30 text-primary"
                                                }`}>
                                                    {mod.role === "Owner" ? t("hub.roleOwner") : t("hub.communitymanagemoderation_122")}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-mono text-text-faint mt-0.5">
                                                {t("hub.appointedDate", { date: mod.assignedAt })}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        {mod.role !== "Owner" ? (
                                            isOwner ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDemoteModerator(mod.id, mod.name)}
                                                    className="px-2.5 py-1 rounded bg-surface hover:bg-rose-500/10 hover:border-rose-500/30 border border-divider-primary text-[11px] font-semibold text-rose-400 transition-colors cursor-pointer"
                                                >
                                                    {t('hub.communitymanagemoderation_121')}
                                                </button>
                                            ) : (
                                                <span className="text-[11px] font-mono text-text-faint px-2">
                                                    {t('hub.communitymanagemoderation_122')}
                                                </span>
                                            )
                                        ) : (
                                            <span className="text-[11px] font-mono text-text-faint italic px-2">
                                                {t('hub.communitymanagemoderation_123')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Inline Promote Modal */}
                    {isPromoteModalOpen && isOwner && (
                        <div className="p-4 rounded-[6px] border border-primary/40 bg-surface-inner flex flex-col gap-3 animate-fade-in">
                            <span className="text-xs font-bold text-text">
                                {t('hub.communitymanagemoderation_124')}
                            </span>
                            <p className="text-xs text-text-muted">
                                {t('hub.communitymanagemoderation_125')}
                            </p>
                            <div className="flex items-center gap-2">
                                <select
                                    value={promoteCandidateId}
                                    onChange={(e) => setPromoteCandidateId(e.target.value)}
                                    className="flex-1 h-8 px-3 rounded-[4px] bg-surface border border-divider-primary text-xs text-text focus:outline-none focus:border-primary"
                                >
                                    <option value="">
                                        {promotableMembers.length === 0
                                            ? t("hub.noEligibleMembers")
                                            : t("hub.selectMemberOption")}
                                    </option>
                                    {promotableMembers.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} ({m.handle})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    disabled={!promoteCandidateId || changeRoleMutation.isPending}
                                    onClick={handlePromoteCandidate}
                                    className="px-3.5 h-8 rounded-[4px] bg-primary text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                                >
                                    {t('hub.communitymanagemoderation_126')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsPromoteModalOpen(false)}
                                    className="px-3 h-8 rounded-[4px] bg-surface hover:bg-surface-hover text-xs font-medium text-text-muted cursor-pointer"
                                >
                                    {t('hub.communitymanagemoderation_127')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT 4: MODERATION HISTORY AUDIT LOG */}
            {subTab === "history" && (
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between text-xs text-text-muted px-1">
                        <span>{t('hub.communitymanagemoderation_128')}</span>
                        <span className="text-text-faint text-[11px]">{t('hub.communitymanagemoderation_129')}</span>
                    </div>

                    {modHistory.length === 0 ? (
                        <div className="p-8 text-center bg-surface-inner/40 rounded-[6px] border border-divider-primary/40">
                            <p className="text-xs text-text-muted">{t('hub.communitymanagemoderation_130')}</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-divider-primary/30 border border-divider-primary/50 bg-surface-inner/40 rounded-[6px] overflow-hidden text-xs">
                            {modHistory.map((item) => (
                                <div
                                    key={item.id}
                                    className="p-3 flex items-center justify-between gap-3 hover:bg-surface-hover/30 transition-colors"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="font-bold text-text">{item.actor}</span>
                                            <span className="text-text-muted">{item.action}</span>
                                            <span className="font-mono text-primary">{item.target}</span>
                                            {item.reason && (
                                                <span className="text-text-faint text-[11px]">({item.reason})</span>
                                            )}
                                        </div>
                                    </div>
                                    <span className="font-mono text-text-faint text-[11px] shrink-0">
                                        {item.timestamp}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
