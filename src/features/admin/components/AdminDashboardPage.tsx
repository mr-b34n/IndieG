import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { TabBar } from "@/shared/components/ui/TabBar";
import {
    ShieldCheck,
    Flag,
    Bug,
    Users,
    Buildings,
    Megaphone,
    CircleNotch,
    CheckCircle,
    XCircle,
    WarningCircle,
    PauseCircle,
    PlayCircle,
    Archive,
    PaperPlaneRight,
} from "@phosphor-icons/react";
import {
    reportsApi,
    feedbackApi,
    usersApi,
    communitiesApi,
    notificationsApi,
    extractReportList,
    extractCommunityList,
} from "@/shared/api";
import type {
    ReportDto,
    FeedbackDto,
    FeedbackStatus,
    CommunityDto,
} from "@/shared/api/types";
import { useAuthStore } from "@/features/auth";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { formatTimeAgo } from "@/shared/utils/formatTimeAgo";
import { AppModal } from "@/shared/components/ui/AppModal";

type AdminTab = "reports" | "feedback" | "users" | "communities" | "announcements";

interface AdminUserRow {
    id: string;
    email: string;
    role: string;
    emailVerifiedAt?: string | null;
    createdAt?: string;
}

export function AdminDashboardPage() {
    const { t } = useTranslation();
    useDocumentTitle(t("admin.pageTitle"));
    const navigate = useNavigate();
    const searchParams = useSearch({ strict: false }) as { tab?: string };
    const user = useAuthStore((s) => s.user);
    const authLoading = useAuthStore((s) => s.loading);

    const isAdmin = Boolean(user?.role === "admin");

    const initialTab: AdminTab =
        searchParams?.tab === "feedback" ||
        searchParams?.tab === "users" ||
        searchParams?.tab === "communities" ||
        searchParams?.tab === "announcements"
            ? searchParams.tab
            : "reports";

    const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
    useEffect(() => {
        setActiveTab(initialTab);
    }, [initialTab]);
    const [globalMsg, setGlobalMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    // 1. Reports
    const [reports, setReports] = useState<ReportDto[]>([]);
    const [loadingReports, setLoadingReports] = useState(false);
    const [reportFilter, setReportFilter] = useState<string>("pending");
    const [resolvingId, setResolvingId] = useState<string | null>(null);

    // 2. Feedback
    const [feedbacks, setFeedbacks] = useState<FeedbackDto[]>([]);
    const [loadingFeedback, setLoadingFeedback] = useState(false);
    const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<"" | FeedbackStatus>("");
    const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
    const [updatingFbId, setUpdatingFbId] = useState<string | null>(null);

    // 3. Users
    const [users, setUsers] = useState<AdminUserRow[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [userSearch, setUserSearch] = useState("");

    // 4. Communities
    const [communities, setCommunities] = useState<CommunityDto[]>([]);
    const [loadingComms, setLoadingComms] = useState(false);
    const [commActionId, setCommActionId] = useState<string | null>(null);
    const [pendingCommConfirm, setPendingCommConfirm] = useState<{
        id: string;
        name: string;
        action: "suspend" | "archive";
    } | null>(null);

    // 5. System Announcement
    const [annTitle, setAnnTitle] = useState("");
    const [annContent, setAnnContent] = useState("");
    const [annLink, setAnnLink] = useState("");
    const [sendingAnn, setSendingAnn] = useState(false);

    const loadReports = useCallback(async () => {
        setLoadingReports(true);
        try {
            const raw = await reportsApi.getAll(
                reportFilter !== "all" ? { status: reportFilter, limit: 50 } : { limit: 50 }
            );
            setReports(extractReportList(raw));
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.loadReports") });
        } finally {
            setLoadingReports(false);
        }
    }, [reportFilter, t]);

    const loadFeedbacks = useCallback(async () => {
        setLoadingFeedback(true);
        try {
            const res = await feedbackApi.getAll({
                page: 1,
                limit: 50,
                status: feedbackStatusFilter || undefined,
            });
            setFeedbacks(Array.isArray(res?.data) ? res.data : []);
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.loadFeedback") });
        } finally {
            setLoadingFeedback(false);
        }
    }, [feedbackStatusFilter, t]);

    const loadUsers = useCallback(async () => {
        setLoadingUsers(true);
        try {
            const raw = (await usersApi.getAll()) as unknown;
            const list = Array.isArray(raw)
                ? raw
                : raw && typeof raw === "object" && Array.isArray((raw as { data?: unknown[] }).data)
                ? (raw as { data: AdminUserRow[] }).data
                : [];
            setUsers(list as AdminUserRow[]);
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.loadUsers") });
        } finally {
            setLoadingUsers(false);
        }
    }, [t]);

    const loadCommunities = useCallback(async () => {
        setLoadingComms(true);
        try {
            const raw = await communitiesApi.getAll({ limit: 50 });
            setCommunities(extractCommunityList(raw));
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.loadCommunities") });
        } finally {
            setLoadingComms(false);
        }
    }, [t]);

    useEffect(() => {
        if (!isAdmin) return;
        let cancelled = false;
        void Promise.resolve().then(() => {
            if (cancelled) return;
            if (activeTab === "reports") void loadReports();
            if (activeTab === "feedback") void loadFeedbacks();
            if (activeTab === "users") void loadUsers();
            if (activeTab === "communities") void loadCommunities();
        });
        return () => {
            cancelled = true;
        };
    }, [isAdmin, activeTab, loadReports, loadFeedbacks, loadUsers, loadCommunities]);

    const handleResolveReport = async (id: string, status: "resolved" | "dismissed") => {
        setResolvingId(id);
        setGlobalMsg(null);
        try {
            await reportsApi.resolve(id, { status });
            setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
            const statusLabel = t(`admin.reports.status.${status}`);
            setGlobalMsg({ type: "ok", text: t("admin.reports.statusUpdated", { status: statusLabel }) });
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.resolveReport") });
        } finally {
            setResolvingId(null);
        }
    };

    const handleUpdateFeedback = async (id: string, status: FeedbackStatus) => {
        setUpdatingFbId(id);
        setGlobalMsg(null);
        try {
            const note = adminNotes[id];
            const updated = await feedbackApi.updateStatus(id, {
                status,
                ...(note !== undefined ? { adminNote: note } : {}),
            });
            setFeedbacks((prev) => prev.map((f) => (f.id === id ? updated : f)));
            setGlobalMsg({ type: "ok", text: t("admin.feedback.statusUpdated") });
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.updateFeedback") });
        } finally {
            setUpdatingFbId(null);
        }
    };

    const handleCommunityAction = async (id: string, action: "suspend" | "archive" | "reactivate") => {
        setCommActionId(id);
        setGlobalMsg(null);
        try {
            if (action === "suspend") await communitiesApi.suspend(id);
            if (action === "archive") await communitiesApi.archive(id);
            if (action === "reactivate") await communitiesApi.reactivate(id);
            const actionLabel = t(`admin.communities.${action}`);
            setGlobalMsg({ type: "ok", text: t("admin.communities.actionSuccess", { action: actionLabel }) });
            void loadCommunities();
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.communityAction") });
        } finally {
            setCommActionId(null);
        }
    };

    const handleSendAnnouncement = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!annTitle.trim() || !annContent.trim()) return;
        setSendingAnn(true);
        setGlobalMsg(null);
        try {
            const res = await notificationsApi.createSystemAnnouncement({
                title: annTitle.trim(),
                content: annContent.trim(),
                ...(annLink.trim() ? { link: annLink.trim() } : {}),
            });
            setAnnTitle("");
            setAnnContent("");
            setAnnLink("");
            setGlobalMsg({
                type: "ok",
                text: t("admin.announcements.sentSuccess", { count: res?.deliveredCount ?? 0 }),
            });
        } catch (err: unknown) {
            setGlobalMsg({ type: "err", text: err instanceof Error ? err.message : t("admin.errors.sendAnnouncement") });
        } finally {
            setSendingAnn(false);
        }
    };

    if (!authLoading && !isAdmin) {
        return (
            <div className="max-w-lg mx-auto my-12 p-8 rounded-2xl bg-surface border border-border text-center space-y-4">
                <WarningCircle className="size-10 text-rose-400 mx-auto" />
                <h2 className="text-lg font-black text-text">{t("admin.forbidden.title")}</h2>
                <p className="text-xs text-text-muted">
                    {t("admin.forbidden.description")}
                </p>
                <button
                    type="button"
                    onClick={() => navigate({ to: "/" })}
                    className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
                >
                    {t("admin.forbidden.backHome")}
                </button>
            </div>
        );
    }

    const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
        { id: "reports", label: t("admin.tabs.reports"), icon: Flag },
        { id: "feedback", label: t("admin.tabs.feedback"), icon: Bug },
        { id: "users", label: t("admin.tabs.users"), icon: Users },
        { id: "communities", label: t("admin.tabs.communities"), icon: Buildings },
        { id: "announcements", label: t("admin.tabs.announcements"), icon: Megaphone },
    ];

    return (
        <div className="w-full max-w-6xl mx-auto py-4 space-y-6 text-text">
            {/* Header */}
            <div className="p-5 rounded-2xl bg-surface border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div>
                    <h1 className="text-xl font-black text-text flex items-center gap-2">
                        <ShieldCheck className="size-6 text-rose-400" />
                        <span>{t("admin.header.title")}</span>
                    </h1>
                    <p className="text-xs text-text-muted mt-0.5">
                        {t("admin.header.subtitle")}
                    </p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <TabBar<AdminTab>
                items={tabs.map((tab) => {
                    const Icon = tab.icon;
                    return {
                        id: tab.id,
                        label: tab.label,
                        icon: <Icon className="size-4" />,
                    };
                })}
                value={activeTab}
                onChange={(nextTab) => {
                    setGlobalMsg(null);
                    setActiveTab(nextTab);
                }}
                ariaLabel={t("admin.header.title")}
                variant="segmented"
                layout="wrap"
                size="md"
            />

            {globalMsg && (
                <div
                    className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        globalMsg.type === "ok"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400"
                    }`}
                >
                    {globalMsg.type === "ok" ? (
                        <CheckCircle className="size-4 shrink-0" />
                    ) : (
                        <WarningCircle className="size-4 shrink-0" />
                    )}
                    <span>{globalMsg.text}</span>
                </div>
            )}

            {/* Tab Content Surface */}
            <div className="p-5 sm:p-6 rounded-2xl bg-surface border border-border/80 shadow-lg min-h-[420px]">
                {/* TAB 1: REPORTS */}
                {activeTab === "reports" && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <h2 className="text-sm font-extrabold uppercase tracking-wider">
                                {t("admin.reports.heading", { count: reports.length })}
                            </h2>
                            <select
                                value={reportFilter}
                                onChange={(e) => setReportFilter(e.target.value)}
                                aria-label={t("admin.reports.filterAria")}
                                className="bg-surface-inner rounded-xl px-3 py-1.5 text-xs font-semibold text-text"
                            >
                                <option value="pending">{t("admin.reports.filterPending")}</option>
                                <option value="resolved">{t("admin.reports.filterResolved")}</option>
                                <option value="dismissed">{t("admin.reports.filterDismissed")}</option>
                                <option value="all">{t("admin.reports.filterAll")}</option>
                            </select>
                        </div>

                        {loadingReports ? (
                            <div className="py-10 text-center text-xs text-text-muted">
                                <CircleNotch className="size-5 animate-spin text-primary mx-auto mb-2" />
                                {t("admin.reports.loading")}
                            </div>
                        ) : reports.length === 0 ? (
                            <p className="py-10 text-center text-xs text-text-muted">{t("admin.reports.empty")}</p>
                        ) : (
                            <div className="space-y-3">
                                {reports.map((r) => (
                                    <div key={r.id} className="p-4 rounded-xl bg-surface-inner flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="space-y-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-extrabold uppercase">
                                                    {r.targetType}
                                                </span>
                                                <span className="text-xs font-bold text-text truncate">
                                                    {t("admin.reports.target", { id: r.targetId })}
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-surface text-[10px] font-bold text-text-muted">
                                                    {t(`admin.reports.status.${r.status}`, { defaultValue: r.status })}
                                                </span>
                                            </div>
                                            <p className="text-xs text-text-muted">{r.reason}</p>
                                            {r.createdAt && (
                                                <p className="text-[10px] text-text-faint">{formatTimeAgo(r.createdAt, t)}</p>
                                            )}
                                        </div>

                                        {r.status === "pending" && (
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    disabled={resolvingId === r.id}
                                                    onClick={() => handleResolveReport(r.id, "resolved")}
                                                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                                >
                                                    <CheckCircle className="size-3.5" />
                                                    <span>{t("admin.reports.resolve")}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={resolvingId === r.id}
                                                    onClick={() => handleResolveReport(r.id, "dismissed")}
                                                    className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-muted text-xs font-bold flex items-center gap-1 cursor-pointer"
                                                >
                                                    <XCircle className="size-3.5" />
                                                    <span>{t("admin.reports.dismiss")}</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: FEEDBACK */}
                {activeTab === "feedback" && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <h2 className="text-sm font-extrabold uppercase tracking-wider">
                                {t("admin.feedback.heading", { count: feedbacks.length })}
                            </h2>
                            <select
                                value={feedbackStatusFilter}
                                onChange={(e) => setFeedbackStatusFilter(e.target.value as "" | FeedbackStatus)}
                                aria-label={t("admin.feedback.filterAria")}
                                className="bg-surface-inner rounded-xl px-3 py-1.5 text-xs font-semibold text-text"
                            >
                                <option value="">{t("admin.feedback.filterAll")}</option>
                                <option value="open">{t("admin.feedback.filterOpen")}</option>
                                <option value="reviewed">{t("admin.feedback.filterReviewed")}</option>
                                <option value="resolved">{t("admin.feedback.filterResolved")}</option>
                            </select>
                        </div>

                        {loadingFeedback ? (
                            <div className="py-10 text-center text-xs text-text-muted">
                                <CircleNotch className="size-5 animate-spin text-primary mx-auto mb-2" />
                                {t("admin.feedback.loading")}
                            </div>
                        ) : feedbacks.length === 0 ? (
                            <p className="py-10 text-center text-xs text-text-muted">{t("admin.feedback.empty")}</p>
                        ) : (
                            <div className="space-y-3">
                                {feedbacks.map((fb) => (
                                    <div key={fb.id} className="p-4 rounded-xl bg-surface-inner space-y-2.5">
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                                        fb.type === "bug"
                                                            ? "bg-rose-500/15 text-rose-400"
                                                            : "bg-primary/15 text-primary"
                                                    }`}
                                                >
                                                    {fb.type}
                                                </span>
                                                <span className="text-xs font-bold text-text">{fb.title}</span>
                                            </div>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface text-text-muted">
                                                {t(`admin.feedback.status.${fb.status}`, { defaultValue: fb.status })}
                                            </span>
                                        </div>
                                        <p className="text-xs text-text-muted whitespace-pre-wrap">{fb.description}</p>
                                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                            <input
                                                type="text"
                                                value={adminNotes[fb.id] ?? fb.adminNote ?? ""}
                                                onChange={(e) =>
                                                    setAdminNotes((prev) => ({ ...prev, [fb.id]: e.target.value }))
                                                }
                                                placeholder={t("admin.feedback.notePlaceholder")}
                                                className="flex-1 bg-surface rounded-lg px-3 py-1.5 text-xs text-text focus:outline-none focus:ring-1 focus:ring-primary"
                                            />
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    disabled={updatingFbId === fb.id}
                                                    onClick={() => handleUpdateFeedback(fb.id, "reviewed")}
                                                    className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold cursor-pointer"
                                                >
                                                    {t("admin.feedback.markReviewed")}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={updatingFbId === fb.id}
                                                    onClick={() => handleUpdateFeedback(fb.id, "resolved")}
                                                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-bold cursor-pointer"
                                                >
                                                    {t("admin.feedback.markResolved")}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: USERS */}
                {activeTab === "users" && (
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h2 className="text-sm font-extrabold uppercase tracking-wider">
                                {t("admin.users.heading", { count: users.length })}
                            </h2>
                            <input
                                type="search"
                                value={userSearch}
                                onChange={(e) => setUserSearch(e.target.value)}
                                placeholder={t("search.placeholder")}
                                className="w-full sm:w-64 px-3 py-1.5 rounded-xl bg-surface-inner border border-border/60 text-xs text-text placeholder:text-text-faint focus:outline-none focus:border-primary"
                            />
                        </div>
                        {loadingUsers ? (
                            <div className="py-10 text-center text-xs text-text-muted">
                                <CircleNotch className="size-5 animate-spin text-primary mx-auto mb-2" />
                                {t("admin.users.loading")}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-border/70 text-[11px] uppercase text-text-muted">
                                        <tr>
                                            <th className="py-2.5 pr-4">{t("admin.users.colEmail")}</th>
                                            <th className="py-2.5 pr-4">{t("admin.users.colRole")}</th>
                                            <th className="py-2.5 pr-4">{t("admin.users.colEmailVerified")}</th>
                                            <th className="py-2.5">{t("admin.users.colCreatedAt")}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/40">
                                        {users
                                            .filter((u) => {
                                                const q = userSearch.trim().toLowerCase();
                                                if (!q) return true;
                                                return (
                                                    u.email.toLowerCase().includes(q) ||
                                                    u.role.toLowerCase().includes(q)
                                                );
                                            })
                                            .map((u) => (
                                            <tr key={u.id} className="hover:bg-surface-inner/60">
                                                <td className="py-2.5 pr-4 font-semibold text-text">{u.email}</td>
                                                <td className="py-2.5 pr-4">
                                                    <span
                                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                            u.role === "admin"
                                                                ? "bg-rose-500/15 text-rose-400"
                                                                : "bg-surface-inner text-text-muted"
                                                        }`}
                                                    >
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 pr-4">
                                                    {u.emailVerifiedAt ? (
                                                        <span className="text-emerald-400 font-semibold">{t("admin.users.verified")}</span>
                                                    ) : (
                                                        <span className="text-amber-400 font-semibold">{t("admin.users.unverified")}</span>
                                                    )}
                                                </td>
                                                <td className="py-2.5 text-text-muted">
                                                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 4: COMMUNITIES */}
                {activeTab === "communities" && (
                    <div className="space-y-4">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider">
                            {t("admin.communities.heading", { count: communities.length })}
                        </h2>
                        {loadingComms ? (
                            <div className="py-10 text-center text-xs text-text-muted">
                                <CircleNotch className="size-5 animate-spin text-primary mx-auto mb-2" />
                                {t("admin.communities.loading")}
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {communities.map((c) => {
                                    const statusVal: string = (c as CommunityDto & { status?: string }).status || "active";
                                    return (
                                    <div key={c.id} className="p-3.5 rounded-xl bg-surface-inner flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-xs font-bold text-text truncate">{c.name}</p>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                        statusVal === "suspended"
                                                            ? "bg-amber-500/15 text-amber-400"
                                                            : statusVal === "archived"
                                                            ? "bg-surface text-text-muted"
                                                            : "bg-emerald-500/15 text-emerald-400"
                                                    }`}
                                                >
                                                    {statusVal}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-text-muted truncate">{c.description || t("admin.communities.noDescription")}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                disabled={commActionId === c.id}
                                                onClick={() => setPendingCommConfirm({ id: c.id, name: c.name, action: "suspend" })}
                                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                <PauseCircle className="size-3.5" />
                                                <span>{t("admin.communities.suspend")}</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={commActionId === c.id}
                                                onClick={() => setPendingCommConfirm({ id: c.id, name: c.name, action: "archive" })}
                                                className="px-2.5 py-1.5 rounded-lg bg-surface text-text-muted text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                <Archive className="size-3.5" />
                                                <span>{t("admin.communities.archive")}</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={commActionId === c.id}
                                                onClick={() => handleCommunityAction(c.id, "reactivate")}
                                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                <PlayCircle className="size-3.5" />
                                                <span>{t("admin.communities.reactivate")}</span>
                                            </button>
                                        </div>
                                    </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {pendingCommConfirm && (
                    <AppModal
                        isOpen={true}
                        onClose={() => setPendingCommConfirm(null)}
                        title={t(`admin.communities.${pendingCommConfirm.action}`)}
                        maxWidth="sm"
                    >
                        <div className="space-y-4">
                            <p className="text-xs text-text-muted">
                                {t(`admin.communities.${pendingCommConfirm.action}`)}: <strong className="text-text">{pendingCommConfirm.name}</strong>
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPendingCommConfirm(null)}
                                    className="px-3.5 py-1.5 rounded-lg bg-surface-inner text-xs font-bold text-text-muted hover:text-text cursor-pointer"
                                >
                                    {t("common.cancel")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const target = pendingCommConfirm;
                                        setPendingCommConfirm(null);
                                        void handleCommunityAction(target.id, target.action);
                                    }}
                                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer"
                                >
                                    {t("common.confirm")}
                                </button>
                            </div>
                        </div>
                    </AppModal>
                )}

                {/* TAB 5: SYSTEM ANNOUNCEMENTS */}
                {activeTab === "announcements" && (
                    <form onSubmit={handleSendAnnouncement} className="space-y-4 max-w-2xl">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider">{t("admin.announcements.heading")}</h2>
                        <p className="text-xs text-text-muted">
                            {t("admin.announcements.description")}
                        </p>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">{t("admin.announcements.titleLabel")}</label>
                            <input
                                type="text"
                                required
                                value={annTitle}
                                onChange={(e) => setAnnTitle(e.target.value)}
                                placeholder={t("admin.announcements.titlePlaceholder")}
                                className="w-full bg-surface-inner rounded-xl px-4 py-2.5 text-xs text-text focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">{t("admin.announcements.contentLabel")}</label>
                            <textarea
                                rows={4}
                                required
                                value={annContent}
                                onChange={(e) => setAnnContent(e.target.value)}
                                placeholder={t("admin.announcements.contentPlaceholder")}
                                className="w-full bg-surface-inner rounded-xl p-4 text-xs text-text focus:outline-none focus:ring-1 focus:ring-primary resize-y"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">{t("admin.announcements.linkLabel")}</label>
                            <input
                                type="text"
                                value={annLink}
                                onChange={(e) => setAnnLink(e.target.value)}
                                placeholder={t("admin.announcements.linkPlaceholder")}
                                className="w-full bg-surface-inner rounded-xl px-4 py-2.5 text-xs text-text focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={sendingAnn || !annTitle.trim() || !annContent.trim()}
                            className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                        >
                            {sendingAnn ? (
                                <CircleNotch className="size-4 animate-spin" />
                            ) : (
                                <PaperPlaneRight className="size-4" />
                            )}
                            <span>{t("admin.announcements.sendButton")}</span>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
