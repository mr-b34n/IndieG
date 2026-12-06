import { useMemo, useState } from "react";
import { Laptop, CircleNotch as Loader2, SignOut as LogOut } from "@phosphor-icons/react";
import type { UserSessionDto, UserSessionsResponseDto } from "@/shared/api/types";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { Button } from "@/shared/components/ui/button";
import {
    parseSessionDeviceInfo,
    formatSessionDateTime,
    formatSessionDateOnly,
    getCurrentSessionTokenId,
} from "../../../utils/session-utils";
import { SessionDeviceIcon } from "./SessionDeviceIcon";

export interface ActiveSessionsSectionProps {
    authUserId?: string;
    remoteSessions: UserSessionDto[] | UserSessionsResponseDto | { data?: UserSessionDto[] } | undefined;
    sessionsLoading: boolean;
    sessionsError?: boolean;
    revokingSessionId: string | null;
    isRevokingAll: boolean;
    onRevokeSession: (sessionId: string) => void;
    onRevokeAllOtherSessions: () => void;
}

export function ActiveSessionsSection({
    authUserId,
    remoteSessions,
    sessionsLoading,
    sessionsError = false,
    revokingSessionId,
    isRevokingAll,
    onRevokeSession,
    onRevokeAllOtherSessions,
}: ActiveSessionsSectionProps) {
    const { t } = useTranslation();
    const [mountTime] = useState(() => Date.now());
    const [confirmingRevokeAll, setConfirmingRevokeAll] = useState(false);
    const [confirmingSessionId, setConfirmingSessionId] = useState<string | null>(null);

    const { currentSession, currentInfo, activeOtherSessions, totalActiveSessionsCount } = useMemo(() => {
        const currentTokenId = getCurrentSessionTokenId();
        const rawSessions: UserSessionDto[] = Array.isArray(remoteSessions)
            ? remoteSessions
            : remoteSessions && typeof remoteSessions === "object"
              ? [
                    ...(Array.isArray((remoteSessions as UserSessionsResponseDto).active)
                        ? (remoteSessions as UserSessionsResponseDto).active!
                        : []),
                    ...(Array.isArray((remoteSessions as UserSessionsResponseDto).history)
                        ? (remoteSessions as UserSessionsResponseDto).history!
                        : []),
                    ...(Array.isArray((remoteSessions as { data?: UserSessionDto[] }).data)
                        ? (remoteSessions as { data?: UserSessionDto[] }).data!
                        : []),
                ]
              : [];

        const currentSessionIdx = rawSessions.findIndex(
            (s) => s.isCurrent || (currentTokenId && s.id === currentTokenId)
        );

        const localCurrentSession: UserSessionDto = {
            id: currentTokenId || "session-current",
            user_id: authUserId || "me",
            userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Current Browser",
            created_at: new Date().toISOString(),
            isCurrent: true,
        };

        let currSession: UserSessionDto;
        let othSessions: UserSessionDto[];

        if (currentSessionIdx !== -1) {
            currSession = { ...rawSessions[currentSessionIdx], isCurrent: true };
            othSessions = rawSessions.filter((_, idx) => idx !== currentSessionIdx);
        } else {
            currSession = localCurrentSession;
            othSessions = rawSessions;
        }

        const currInfo = parseSessionDeviceInfo(currSession);

        const activeSessions = othSessions.filter((s) => {
            const isRevoked = Boolean(s.revoked_at || s.isRevoked);
            const isExpired = s.expires_at ? new Date(s.expires_at).getTime() <= mountTime : false;
            return !isRevoked && !isExpired;
        });

        return {
            currentSession: currSession,
            currentInfo: currInfo,
            activeOtherSessions: activeSessions,
            totalActiveSessionsCount: (currSession ? 1 : 0) + activeSessions.length,
        };
    }, [remoteSessions, authUserId, mountTime]);

    const hasActiveOtherSessions = activeOtherSessions.length > 0;
    const currentIp = currentSession.ip_address || currentSession.ip;
    const currentSignedIn = formatSessionDateTime(currentSession.created_at || currentSession.lastActive);
    const currentExpires = currentSession.expires_at ? formatSessionDateTime(currentSession.expires_at) : null;

    return (
        <div className="p-5 sm:p-6 rounded-2xl bg-surface-inner space-y-4 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                    <Laptop className="size-4 text-primary" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                        {t("settings.account.activeSessions", { defaultValue: "Thiết bị & Phiên làm việc" })}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface text-text-muted">
                        {t("settings.account.activeCount", {
                            count: totalActiveSessionsCount,
                            defaultValue: `${totalActiveSessionsCount} đang hoạt động`,
                        })}
                    </span>
                </div>

                {hasActiveOtherSessions && (
                    confirmingRevokeAll ? (
                        <div className="flex items-center gap-1.5">
                            <Button
                                type="button"
                                variant="secondary"
                                size="xs"
                                disabled={isRevokingAll}
                                onClick={() => setConfirmingRevokeAll(false)}
                                className="font-semibold"
                            >
                                {t("common.cancel", { defaultValue: "Hủy" })}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                size="xs"
                                disabled={isRevokingAll || Boolean(revokingSessionId)}
                                onClick={() => {
                                    setConfirmingRevokeAll(false);
                                    onRevokeAllOtherSessions();
                                }}
                                className="gap-1.5 font-bold"
                            >
                                {isRevokingAll ? <Loader2 className="size-3 animate-spin" /> : <LogOut className="size-3" />}
                                <span>{t("common.confirm", { defaultValue: "Xác nhận thu hồi tất cả" })}</span>
                            </Button>
                        </div>
                    ) : (
                        <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            disabled={isRevokingAll || Boolean(revokingSessionId)}
                            onClick={() => setConfirmingRevokeAll(true)}
                            className="gap-1.5 font-bold"
                        >
                            {isRevokingAll ? <Loader2 className="size-3 animate-spin" /> : <LogOut className="size-3" />}
                            <span>{t("settings.account.revokeAllOtherSessions", { defaultValue: "Thu hồi tất cả phiên khác" })}</span>
                        </Button>
                    )
                )}
            </div>

            {sessionsLoading ? (
                <div className="p-8 text-center text-xs text-text-muted space-y-2">
                    <Loader2 className="size-5 animate-spin text-primary mx-auto" />
                    <p>{t("common.loading", { defaultValue: "Đang tải thông tin phiên..." })}</p>
                </div>
            ) : sessionsError ? (
                <div className="p-6 text-center text-xs text-rose-400 bg-rose-500/10 rounded-xl font-medium">
                    {t("settings.account.sessionsLoadError", {
                        defaultValue: "Không thể tải danh sách phiên đăng nhập. Vui lòng thử lại sau.",
                    })}
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="p-4 sm:p-4.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent space-y-2 shadow-xs">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
                                    <SessionDeviceIcon
                                        os={currentInfo.os}
                                        device={currentInfo.device}
                                        deviceType={currentInfo.deviceType}
                                        isMobile={currentInfo.isMobile}
                                        className="size-4.5"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-text truncate">{currentInfo.name}</span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 shrink-0">
                                            {t("settings.account.currentBadge", { defaultValue: "Thiết bị này" })}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span>{t("settings.account.runningSession", { defaultValue: "Đang hoạt động" })}</span>
                            </div>
                        </div>

                        <div className="text-[11px] text-text-muted flex items-center gap-x-2 gap-y-1 flex-wrap pt-1">
                            {currentIp && (
                                <span>
                                    {t("settings.account.ipLabel")}: <strong className="text-text">{currentIp}</strong>
                                </span>
                            )}
                            {currentIp && currentSignedIn && <span>·</span>}
                            {currentSignedIn && (
                                <span>
                                    {t("settings.account.signedInAt", { defaultValue: "Đăng nhập lúc" })} {currentSignedIn}
                                </span>
                            )}
                            {currentExpires && (
                                <>
                                    <span>·</span>
                                    <span>
                                        {t("settings.account.expiresAt", { defaultValue: "Hết hạn" })} {currentExpires}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2 pt-1">
                        <div className="text-[11px] font-extrabold text-text-muted uppercase tracking-wider">
                            {t("settings.account.otherSessionsTitle", { defaultValue: "Các phiên đăng nhập khác" })} ({activeOtherSessions.length})
                        </div>

                        {activeOtherSessions.length > 0 ? (
                            <div className="space-y-2">
                                {activeOtherSessions.map((session) => {
                                    const info = parseSessionDeviceInfo(session);
                                    const isRevoking = revokingSessionId === session.id;
                                    const ip = session.ip_address || session.ip;
                                    const lastActiveDate = session.lastActive
                                        ? formatSessionDateOnly(session.lastActive)
                                        : session.created_at
                                          ? formatSessionDateOnly(session.created_at)
                                          : null;

                                    return (
                                        <div
                                            key={session.id}
                                            className="p-3.5 rounded-xl bg-surface hover:bg-surface-hover flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors shadow-xs"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="size-8 rounded-lg bg-surface-inner text-text-muted flex items-center justify-center shrink-0">
                                                    <SessionDeviceIcon
                                                        os={info.os}
                                                        device={info.device}
                                                        deviceType={info.deviceType}
                                                        isMobile={info.isMobile}
                                                        className="size-4"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-text truncate">{info.name}</div>
                                                    <div className="text-[11px] text-text-muted flex items-center gap-1.5 flex-wrap">
                                                        {ip && <span>{t("settings.account.ipLabel")}: {ip}</span>}
                                                        {ip && lastActiveDate && <span>·</span>}
                                                        {lastActiveDate && (
                                                            <span>
                                                                {session.lastActive
                                                                    ? `${t("settings.account.lastActiveAt", { defaultValue: "Hoạt động gần nhất" })} ${lastActiveDate}`
                                                                    : `${t("settings.account.signedInAt", { defaultValue: "Đăng nhập lúc" })} ${lastActiveDate}`}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 self-end sm:self-center">
                                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                                                    <span className="size-1.5 rounded-full bg-emerald-400" />
                                                    <span>{t("settings.account.active", { defaultValue: "Hoạt động" })}</span>
                                                </span>

                                                {confirmingSessionId === session.id ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Button
                                                            type="button"
                                                            variant="secondary"
                                                            size="xs"
                                                            disabled={isRevoking}
                                                            onClick={() => setConfirmingSessionId(null)}
                                                            className="font-semibold"
                                                        >
                                                            {t("common.cancel", { defaultValue: "Hủy" })}
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="destructive"
                                                            size="xs"
                                                            disabled={isRevoking || Boolean(revokingSessionId) || isRevokingAll}
                                                            onClick={() => {
                                                                setConfirmingSessionId(null);
                                                                onRevokeSession(session.id);
                                                            }}
                                                            className="font-bold"
                                                        >
                                                            {isRevoking && <Loader2 className="size-3 animate-spin" />}
                                                            <span>{t("common.confirm", { defaultValue: "Xác nhận" })}</span>
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="xs"
                                                        disabled={isRevoking || Boolean(revokingSessionId) || isRevokingAll}
                                                        onClick={() => setConfirmingSessionId(session.id)}
                                                        className="font-bold"
                                                    >
                                                        {isRevoking && <Loader2 className="size-3 animate-spin" />}
                                                        <span>{t("settings.account.revokeSession", { defaultValue: "Thu hồi" })}</span>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-4 text-center text-xs text-text-muted bg-surface/50 rounded-xl">
                                {t("settings.account.noSessions", {
                                    defaultValue: "Không có phiên đăng nhập nào khác trên thiết bị lạ.",
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
