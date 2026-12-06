
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useMemo, useState } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { Flag as faFlag, X as faXmark, MicrophoneSlash as faMicrophoneSlash, Trash as faTrashCan } from "@phosphor-icons/react";
import { useReportsQuery, useProfilesListQuery } from "@/shared/api/useQueries";
import { extractReportList, reportsApi } from "@/shared/api";
import { toast } from "@/shared/store/useToastStore";
import { useQueryClient } from "@tanstack/react-query";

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

interface CommunityManageReportsProps {
    communityId?: string;
    communityName: string;
    onNavigateRules: () => void;
    userRole?: "owner" | "admin" | "moderator" | "member";
}

export const CommunityManageReports = ({
    communityId,
}: CommunityManageReportsProps) => {
    const { t, language } = useTranslation();
    const isVi = language === "vi";
    const queryClient = useQueryClient();
    const [reportFilter, setReportFilter] = useState<"all" | "pending" | "resolved" | "dismissed">("all");
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

    const handleResolve = async (
        reportId: string,
        status: "resolved" | "dismissed",
        note: string,
        action?: "none" | "warning" | "content_removed" | "user_banned" | "no_action"
    ) => {
        try {
            setActionLoadingId(reportId);
            await reportsApi.resolve(reportId, {
                status,
                moderatorNote: note,
                moderationAction: action,
            });
            await queryClient.invalidateQueries({ queryKey: ["reports"] });
            toast.success(t("hub.toastReportResolved", { defaultValue: "Đã xử lý báo cáo." }));
        } catch (err) {
            console.error("Failed to resolve report:", err);
            toast.error(t("hub.toastReportResolveFailed", { defaultValue: "Không thể xử lý báo cáo. Vui lòng thử lại." }));
        } finally {
            setActionLoadingId(null);
        }
    };

    const { data: reportsData } = useReportsQuery(
        (communityId ? { communityId } : undefined) as Parameters<typeof useReportsQuery>[0],
        { enabled: Boolean(communityId) }
    );

    const { data: profilesData } = useProfilesListQuery({ limit: 100 });
    const profilesMap = useMemo(() => {
        const map = new Map<string, { name: string; username: string; avatar: string }>();
        if (!profilesData) return map;
        interface RawProfile {
            id?: string | number;
            userId?: string | number;
            displayName?: string;
            name?: string;
            username?: string;
            avatarUrl?: string;
            avatar?: string;
        }
        const rawProfiles: RawProfile[] = Array.isArray(profilesData)
            ? (profilesData as RawProfile[])
            : (profilesData as { data?: RawProfile[]; items?: RawProfile[] } | undefined)?.data
              || (profilesData as { data?: RawProfile[]; items?: RawProfile[] } | undefined)?.items
              || [];
        for (const p of rawProfiles) {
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

    const reports: ReportItem[] = useMemo(() => {
        interface RawReportRecord {
            id: string;
            communityId?: string;
            reporterId?: string;
            reporter?: { name?: string; username?: string };
            targetType?: string;
            targetId?: string;
            postId?: string;
            commentId?: string;
            post?: { title?: string; content?: string; authorId?: string; author?: { name?: string; username?: string } };
            comment?: { content?: string; authorId?: string; author?: { name?: string; username?: string } };
            targetAuthor?: { name?: string; username?: string };
            targetUser?: { name?: string; username?: string };
            reason?: string;
            status?: string;
            createdAt?: string;
            moderatorNote?: string;
            resolutionNote?: string;
        }
        const items = extractReportList(reportsData) as RawReportRecord[];
        const filteredByCommunity = communityId
            ? items.filter((r) => !r.communityId || r.communityId === communityId)
            : items;
        return filteredByCommunity.map((r) => {
            const reporterProfile = r.reporterId ? profilesMap.get(r.reporterId) : undefined;
            const reporterHandle = r.reporter?.username
                ? `@${r.reporter.username}`
                : reporterProfile?.username
                ? `@${reporterProfile.username}`
                : r.reporter?.name || reporterProfile?.name || (r.reporterId ? `@user_${r.reporterId.slice(0, 6)}` : t("hub.reporterFallback"));

            const contentAuthorObj = r.post?.author || r.comment?.author || r.targetAuthor || r.targetUser;
            const contentAuthorId = r.post?.authorId || r.comment?.authorId || (r.targetType === "user" ? r.targetId : undefined);
            const contentAuthorProfile = contentAuthorId ? profilesMap.get(contentAuthorId) : undefined;
            const authorName =
                contentAuthorObj?.name ||
                contentAuthorObj?.username ||
                contentAuthorProfile?.name ||
                contentAuthorProfile?.username ||
                (contentAuthorId ? t("hub.userWithId", { id: contentAuthorId.slice(0, 6) }) : "");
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
                t("hub.reportContentUnavailable");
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
                reason: r.reason || t("hub.reportReasonUnspecified"),
                createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString(isVi ? "vi-VN" : "en-US", { hour: '2-digit', minute: '2-digit' }) : t("hub.communitymanagemoderation_83"),
                status,
            };
        });
    }, [reportsData, profilesMap, isVi, communityId, t]);

    return (
        <div className="w-full flex flex-col gap-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-extrabold text-text tracking-wide uppercase">
                    {t("hub.manageReportsTitle")}
                </h1>
                <p className="text-sm text-text-muted">
                    {t("hub.manageReportsSubtitle")}
                </p>
            </div>

            <div className="flex flex-col gap-4">
                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold border-b border-divider-primary/40 pb-2">
                    {(["all", "pending", "resolved", "dismissed"] as const).map((mode) => {
                        const count = mode === "all" ? reports.length : reports.filter((r) => r.status === mode).length;
                        const label =
                            mode === "all" ? t("hub.communitymanagemoderation_105")
                            : mode === "pending" ? t("hub.communitymanagemoderation_106")
                            : mode === "resolved" ? t("hub.communitymanagemoderation_107")
                            : t("hub.communitymanagemoderation_108");
                        const isActive = reportFilter === mode;
                        return (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => setReportFilter(mode)}
                                className={`flex items-center gap-2 pb-2 -mb-2 border-b-2 transition-colors cursor-pointer ${
                                    isActive
                                        ? "border-primary text-text"
                                        : "border-transparent text-text-muted hover:text-text"
                                }`}
                            >
                                <span className="uppercase tracking-wider">{label}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] ${isActive ? "bg-primary/20 text-primary" : "bg-surface-inner text-text-faint"}`}>
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Report List */}
                <div className="flex flex-col gap-3">
                    {reports.filter((r) => reportFilter === "all" || r.status === reportFilter).length === 0 ? (
                        <div className="p-8 text-center bg-surface-inner/40 rounded-[6px] border border-divider-primary/40">
                            <p className="text-sm text-text-muted">{t("hub.noReportsFound")}</p>
                        </div>
                    ) : (
                        reports
                            .filter((r) => reportFilter === "all" || r.status === reportFilter)
                            .map((report) => (
                                <div key={report.id} className="flex flex-col gap-3 pb-4 border-b border-divider-primary/30 last:border-0">
                                    <div className="flex items-center justify-between text-[11px] font-mono text-text-faint">
                                        <div className="flex items-center gap-2 uppercase tracking-widest">
                                            <span className="font-bold text-text-muted">{report.targetType}</span>
                                        </div>
                                        <span>{report.createdAt}</span>
                                    </div>
                                    
                                    <div className="flex flex-col gap-1.5">
                                        <h3 className="text-sm font-bold text-text">{report.targetTitle}</h3>
                                        <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                                            "{report.targetExcerpt}"
                                        </p>
                                    </div>
                                    
                                    <div className="flex items-center gap-4 text-xs font-mono text-text-muted mt-1 flex-wrap">
                                        {report.authorHandle && (
                                            <div className="flex items-center gap-1.5">
                                                <span>{t("hub.reportAuthorLabel")}</span>
                                                <span className="text-text font-bold">{report.authorHandle}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-1.5">
                                            <span>{t("hub.reportedByLabel")}</span>
                                            <span className="text-primary font-bold">{report.reporterName}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-start gap-2 mt-1">
                                        <FontAwesomeIcon icon={faFlag} className="text-[10px] text-amber-500 mt-0.5" />
                                        <span className="text-xs font-semibold text-amber-500/90">{report.reason}</span>
                                    </div>

                                    {report.status === "pending" && (
                                        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-divider-primary/20">
                                            <button
                                                type="button"
                                                disabled={actionLoadingId === report.id}
                                                onClick={() => handleResolve(report.id, "dismissed", t("hub.reportDismissNote"), "no_action")}
                                                className="text-xs font-bold text-text-muted hover:text-text transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                                            >
                                                <FontAwesomeIcon icon={faXmark} /> {t("hub.communitymanagemoderation_111")}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={actionLoadingId === report.id}
                                                onClick={() => handleResolve(report.id, "resolved", t("hub.reportWarnNote"), "warning")}
                                                className="text-xs font-bold text-amber-500 hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1.5 ml-2 disabled:opacity-50"
                                            >
                                                <FontAwesomeIcon icon={faMicrophoneSlash} /> {t("hub.communitymanagemoderation_113")}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={actionLoadingId === report.id}
                                                onClick={() => handleResolve(report.id, "resolved", t("hub.reportRemoveNote"), "content_removed")}
                                                className="text-xs font-bold text-rose-500 hover:text-rose-400 transition-colors cursor-pointer flex items-center gap-1.5 ml-auto disabled:opacity-50"
                                            >
                                                <FontAwesomeIcon icon={faTrashCan} /> {t("hub.communitymanagemoderation_115")}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))
                    )}
                </div>
            </div>
        </div>
    );
};
