import React, { useEffect, useRef, useState } from "react";
import {
    CheckCircle as CheckCircle2,
    WarningCircle as AlertCircle,
    Clock,
    Envelope as Mail,
    Eye,
    EyeSlash as EyeOff,
    Copy,
    Check,
    CircleNotch as Loader2,
} from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/utils/cn";

export interface EmailManagementCardProps {
    isEmailVerified: boolean;
    emailPendingVerify: boolean;
    verifyCooldownSeconds: number;
    isSendingVerifyEmail: boolean;
    isCheckingVerify: boolean;
    displayEmail: string;
    authLoading: boolean;
    emailSuccessMsg: string | null;
    emailErrorMsg: string | null;
    pendingNewEmail?: string | null;
    isChangingEmail: boolean;
    isCancellingEmailChange: boolean;
    newEmail: string;
    emailPasswordConfirm: string;
    onNewEmailChange: (val: string) => void;
    onEmailPasswordConfirmChange: (val: string) => void;
    onConfirmVerification: () => void;
    onSendVerificationEmail: () => void;
    onChangeEmailSubmit: (e: React.FormEvent) => void;
    onCancelEmailChange?: () => void;
}

export function EmailManagementCard({
    isEmailVerified,
    emailPendingVerify,
    verifyCooldownSeconds,
    isSendingVerifyEmail,
    isCheckingVerify,
    displayEmail,
    authLoading,
    emailSuccessMsg,
    emailErrorMsg,
    pendingNewEmail,
    isChangingEmail,
    isCancellingEmailChange,
    newEmail,
    emailPasswordConfirm,
    onNewEmailChange,
    onEmailPasswordConfirmChange,
    onConfirmVerification,
    onSendVerificationEmail,
    onChangeEmailSubmit,
    onCancelEmailChange,
}: EmailManagementCardProps) {
    const { t } = useTranslation();
    const [copiedEmail, setCopiedEmail] = useState(false);
    const [showEmailConfirmPwd, setShowEmailConfirmPwd] = useState(false);
    const [confirmingCancelEmail, setConfirmingCancelEmail] = useState(false);
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, []);

    const handleCopyEmail = async () => {
        if (!displayEmail) return;
        try {
            if (!navigator?.clipboard?.writeText) return;
            await navigator.clipboard.writeText(displayEmail);
            setCopiedEmail(true);
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => setCopiedEmail(false), 2000);
        } catch {
            // Clipboard permission denied or unavailable
        }
    };

    return (
        <div className="p-5 sm:p-6 rounded-2xl bg-surface-inner flex flex-col justify-between space-y-4 shadow-sm">
            <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Mail className="size-4 text-primary" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                            {t("settings.account.emailCardTitle", { defaultValue: "Email tài khoản" })}
                        </span>
                    </div>

                    <span
                        className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1.5",
                            isEmailVerified
                                ? "bg-emerald-500/15 text-emerald-400"
                                : emailPendingVerify
                                  ? "bg-amber-500/15 text-amber-400"
                                  : "bg-rose-500/15 text-rose-400"
                        )}
                    >
                        {isEmailVerified ? (
                            <>
                                <CheckCircle2 className="size-3" />
                                <span>{t("settings.account.verified", { defaultValue: "Đã xác minh" })}</span>
                            </>
                        ) : emailPendingVerify ? (
                            <>
                                <Clock className="size-3" />
                                <span>{t("settings.account.pendingVerify", { defaultValue: "Chờ xác nhận" })}</span>
                            </>
                        ) : (
                            <>
                                <AlertCircle className="size-3" />
                                <span>{t("settings.account.unverified", { defaultValue: "Chưa xác minh" })}</span>
                            </>
                        )}
                    </span>
                </div>

                <div className="p-3.5 rounded-xl bg-surface flex items-center justify-between gap-3 shadow-xs">
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-text truncate">
                            {displayEmail ||
                                (authLoading ? (
                                    <span className="text-text-muted font-normal italic">
                                        {t("common.loading", { defaultValue: "Đang tải..." })}
                                    </span>
                                ) : (
                                    <span className="text-text-muted font-normal italic">
                                        {t("settings.account.noEmail", { defaultValue: "Chưa cập nhật" })}
                                    </span>
                                ))}
                        </div>
                    </div>

                    {displayEmail && (
                        <button
                            type="button"
                            onClick={handleCopyEmail}
                            title={t("settings.account.copyEmail", { defaultValue: "Sao chép địa chỉ email" })}
                            className="size-7 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text cursor-pointer flex items-center justify-center transition-colors"
                        >
                            {copiedEmail ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                        </button>
                    )}
                </div>

                {!isEmailVerified && (
                    <div className="p-3.5 rounded-xl bg-amber-500/[0.08] space-y-2.5">
                        <p className="text-[11px] text-amber-300 leading-relaxed font-medium">
                            {emailPendingVerify
                                ? t("settings.account.pendingVerifyNotice", {
                                      defaultValue: "Đã gửi email xác thực. Vui lòng kiểm tra hộp thư của bạn để hoàn tất kích hoạt tài khoản.",
                                  })
                                : t("settings.account.unverifiedNotice", {
                                      defaultValue: "Vui lòng xác minh hòm thư để bảo vệ tài khoản và mở khóa đầy đủ tính năng thảo luận.",
                                  })}
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2">
                            {emailPendingVerify ? (
                                <>
                                    <Button
                                        size="sm"
                                        onClick={onConfirmVerification}
                                        disabled={isCheckingVerify}
                                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold shadow-xs"
                                    >
                                        {isCheckingVerify && <Loader2 className="size-3.5 animate-spin" />}
                                        <span>{t("settings.account.confirmVerifiedBtn", { defaultValue: "Tôi đã xác minh" })}</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        onClick={onSendVerificationEmail}
                                        disabled={isSendingVerifyEmail || verifyCooldownSeconds > 0}
                                        className="flex-1 bg-surface text-amber-300 hover:text-amber-200"
                                    >
                                        {isSendingVerifyEmail && <Loader2 className="size-3.5 animate-spin" />}
                                        <span>
                                            {t("settings.account.resendVerificationEmail", { defaultValue: "Gửi lại email" })}
                                            {verifyCooldownSeconds > 0 ? ` (${verifyCooldownSeconds}s)` : ""}
                                        </span>
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={onSendVerificationEmail}
                                    disabled={isSendingVerifyEmail || verifyCooldownSeconds > 0}
                                    className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-xs"
                                >
                                    {isSendingVerifyEmail && <Loader2 className="size-3.5 animate-spin" />}
                                    <span>
                                        {t("settings.account.sendVerificationEmail", { defaultValue: "Gửi email xác thực" })}
                                        {verifyCooldownSeconds > 0 ? ` (${verifyCooldownSeconds}s)` : ""}
                                    </span>
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="pt-3 border-t border-border/50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                        {t("settings.account.changeEmailTitle", { defaultValue: "Đổi địa chỉ Email" })}
                    </span>
                </div>

                {emailSuccessMsg && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0" />
                        <span>{emailSuccessMsg}</span>
                    </div>
                )}

                {emailErrorMsg && (
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 text-xs font-bold flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{emailErrorMsg}</span>
                    </div>
                )}

                {pendingNewEmail && (
                    <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                            <div className="text-[11px] text-text leading-relaxed">
                                <span className="font-bold text-primary block">
                                    {t("settings.account.pendingEmailChangeTitle", { defaultValue: "Đang chờ xác nhận email mới" })}
                                </span>
                                <span className="text-text-muted">
                                    {t("settings.account.pendingEmailChangeDesc", {
                                        email: pendingNewEmail,
                                        defaultValue: `Đã gửi liên kết xác nhận đến ${pendingNewEmail}. Vui lòng kiểm tra hộp thư để hoàn tất.`,
                                    })}
                                </span>
                            </div>
                            {onCancelEmailChange && (
                                confirmingCancelEmail ? (
                                    <div className="flex items-center gap-1 shrink-0">
                                        <Button
                                            type="button"
                                            size="xs"
                                            variant="secondary"
                                            disabled={isCancellingEmailChange}
                                            onClick={() => setConfirmingCancelEmail(false)}
                                            className="text-[10px] font-semibold"
                                        >
                                            {t("common.no", { defaultValue: "Không" })}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="xs"
                                            variant="destructive"
                                            disabled={isCancellingEmailChange}
                                            onClick={() => {
                                                setConfirmingCancelEmail(false);
                                                onCancelEmailChange();
                                            }}
                                            className="text-[10px] font-bold"
                                        >
                                            {isCancellingEmailChange && <Loader2 className="size-3 animate-spin" />}
                                            <span>{t("common.confirm", { defaultValue: "Xác nhận" })}</span>
                                        </Button>
                                    </div>
                                ) : (
                                    <Button
                                        type="button"
                                        size="xs"
                                        variant="secondary"
                                        disabled={isCancellingEmailChange || isChangingEmail}
                                        onClick={() => setConfirmingCancelEmail(true)}
                                        className="shrink-0 text-[10px] font-bold"
                                    >
                                        {isCancellingEmailChange && <Loader2 className="size-3 animate-spin" />}
                                        <span>{t("common.cancel", { defaultValue: "Hủy" })}</span>
                                    </Button>
                                )
                            )}
                        </div>
                        <p className="text-[10px] text-text-muted">
                            {t("settings.account.pendingEmailOverwriteHint", {
                                defaultValue: "Gửi email mới bên dưới sẽ thay thế yêu cầu đang chờ này.",
                            })}
                        </p>
                    </div>
                )}

                <form onSubmit={onChangeEmailSubmit} className="space-y-2.5">
                    <div>
                        <label className="text-[11px] font-semibold text-text-muted block mb-1">
                            {t("settings.account.newEmailLabel", { defaultValue: "Địa chỉ Email mới" })}
                        </label>
                        <input
                            type="email"
                            required
                            autoComplete="email"
                            value={newEmail}
                            onChange={(e) => onNewEmailChange(e.target.value)}
                            placeholder={t("settings.account.newEmailPlaceholder", { defaultValue: "example@domain.com" })}
                            className="w-full bg-surface rounded-xl px-3.5 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                        />
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-text-muted block mb-1">
                            {t("settings.account.confirmCurrentPasswordLabel")}
                        </label>
                        <div className="relative">
                            <input
                                type={showEmailConfirmPwd ? "text" : "password"}
                                required
                                autoComplete="current-password"
                                value={emailPasswordConfirm}
                                onChange={(e) => onEmailPasswordConfirmChange(e.target.value)}
                                placeholder={t("settings.account.currentPasswordPlaceholder", { defaultValue: "Nhập mật khẩu hiện tại..." })}
                                className="w-full bg-surface rounded-xl pl-3.5 pr-9 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                            />
                            <button
                                type="button"
                                onClick={() => setShowEmailConfirmPwd(!showEmailConfirmPwd)}
                                aria-label={showEmailConfirmPwd ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                            >
                                {showEmailConfirmPwd ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                            </button>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        disabled={isChangingEmail || isCancellingEmailChange || !newEmail.trim() || !emailPasswordConfirm.trim()}
                        className="w-full bg-primary hover:bg-primary-hover text-white font-bold shadow-sm"
                    >
                        {isChangingEmail ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                <span>{t("settings.account.sendingEmailChange", { defaultValue: "Đang gửi xác nhận..." })}</span>
                            </>
                        ) : (
                            <span>{t("settings.account.changeEmailBtn", { defaultValue: "Gửi liên kết xác nhận đổi Email" })}</span>
                        )}
                    </Button>
                </form>
            </div>
        </div>
    );
}
