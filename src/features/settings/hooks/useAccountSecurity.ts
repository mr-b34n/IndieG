import React, { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuthStore, checkPasswordRequirements } from "@/features/auth";
import { authApi, profilesApi, usersApi } from "@/shared/api";
import { queryClient } from "@/shared/lib/queryClient";
import {
    QUERY_KEYS,
    useUserSessionsQuery,
    useRevokeSessionMutation,
    useRevokeAllSessionsMutation,
} from "@/shared/api/useQueries";
import type { TranslateFn } from "@/shared/hooks/useTranslate";
import { isDangerConfirmationValid } from "../utils/danger-modal-utils";
import type { DangerModalState } from "../components/tabs/account/DangerZoneSection";

export function useAccountSecurity(isAccountTabActive: boolean, t: TranslateFn) {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const updateUser = useAuthStore((state) => state.updateUser);
    const isLoggedIn = !!user;

    // Sessions
    const { data: remoteSessions, isLoading: sessionsLoading } = useUserSessionsQuery(undefined, {
        enabled: isAccountTabActive,
    });
    const revokeSessionMutation = useRevokeSessionMutation();
    const revokeAllSessionsMutation = useRevokeAllSessionsMutation();
    const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
    const [isRevokingAll, setIsRevokingAll] = useState(false);

    const handleRevokeSession = async (sessionId: string) => {
        try {
            setRevokingSessionId(sessionId);
            await revokeSessionMutation.mutateAsync(sessionId);
        } catch (err) {
            console.error("Failed to revoke session:", err);
        } finally {
            setRevokingSessionId(null);
        }
    };

    const handleRevokeAllOtherSessions = async () => {
        if (
            !window.confirm(
                t("settings.account.confirmRevokeAll", {
                    defaultValue: "Bạn có chắc muốn thu hồi tất cả các phiên đăng nhập khác không?",
                })
            )
        ) {
            return;
        }
        try {
            setIsRevokingAll(true);
            await revokeAllSessionsMutation.mutateAsync();
        } catch (err) {
            console.error("Failed to revoke all sessions:", err);
        } finally {
            setIsRevokingAll(false);
        }
    };

    // Email verification & change
    const isEmailVerified = user?.isVerified || false;
    const displayEmail = user?.email || "";
    const [emailPendingVerify, setEmailPendingVerify] = useState(false);
    const [isSendingVerifyEmail, setIsSendingVerifyEmail] = useState(false);
    const [isCheckingVerify, setIsCheckingVerify] = useState(false);
    const [pendingNewEmail, setPendingNewEmail] = useState<string | null>(null);
    const [isChangingEmail, setIsChangingEmail] = useState(false);
    const [isCancellingEmailChange, setIsCancellingEmailChange] = useState(false);
    const [newEmail, setNewEmail] = useState("");
    const [emailPasswordConfirm, setEmailPasswordConfirm] = useState("");
    const [emailSuccessMsg, setEmailSuccessMsg] = useState<string | null>(null);
    const [emailErrorMsg, setEmailErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        if (!isLoggedIn || !isAccountTabActive) return;
        let cancelled = false;
        authApi
            .me()
            .then((me) => {
                if (cancelled) return;
                const pending = (me as unknown as { pendingEmail?: string | null })?.pendingEmail;
                setPendingNewEmail(pending || null);
            })
            .catch(() => {
                // Non-critical
            });
        return () => {
            cancelled = true;
        };
    }, [isLoggedIn, isAccountTabActive]);

    // Password change
    const [changePwdState, setChangePwdState] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [changePwdLoading, setChangePwdLoading] = useState(false);
    const [changePwdError, setChangePwdError] = useState<string | null>(null);
    const [changePwdSuccess, setChangePwdSuccess] = useState<string | null>(null);

    const handleChangePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setChangePwdError(null);
        setChangePwdSuccess(null);

        if (!changePwdState.currentPassword) {
            setChangePwdError(t("settings.account.pwdRequireCurrent", { defaultValue: "Vui lòng nhập mật khẩu hiện tại!" }));
            return;
        }
        const pwdCheck = checkPasswordRequirements(changePwdState.newPassword);
        if (pwdCheck.isOverMax) {
            setChangePwdError(t("auth.errPasswordMaxExceeded", { defaultValue: "Mật khẩu mới không được vượt quá 72 ký tự!" }));
            return;
        }
        if (!pwdCheck.isValid) {
            setChangePwdError(
                t("auth.errPasswordRequirements", {
                    defaultValue: "Mật khẩu mới phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và ký tự đặc biệt!",
                })
            );
            return;
        }
        if (changePwdState.newPassword !== changePwdState.confirmPassword) {
            setChangePwdError(t("settings.account.pwdMatchError", { defaultValue: "Mật khẩu xác nhận không trùng khớp!" }));
            return;
        }

        setChangePwdLoading(true);
        try {
            await usersApi.changePassword({
                oldPassword: changePwdState.currentPassword,
                newPassword: changePwdState.newPassword,
            });
            setChangePwdSuccess(t("settings.account.pwdSuccess", { defaultValue: "Đổi mật khẩu thành công!" }));
            setChangePwdState({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.account.pwdError", { defaultValue: "Không thể cập nhật mật khẩu. Vui lòng thử lại." });
            setChangePwdError(message);
        } finally {
            setChangePwdLoading(false);
        }
    };

    const handleChangeEmailSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setEmailErrorMsg(null);
        setEmailSuccessMsg(null);

        const trimmedEmail = newEmail.trim().toLowerCase();
        if (!trimmedEmail || !trimmedEmail.includes("@")) {
            setEmailErrorMsg(t("settings.account.invalidEmailMsg", { defaultValue: "Vui lòng nhập địa chỉ email hợp lệ!" }));
            return;
        }
        if (!emailPasswordConfirm) {
            setEmailErrorMsg(
                t("settings.account.requireCurrentPasswordMsg", {
                    defaultValue: "Vui lòng nhập mật khẩu hiện tại để xác nhận đổi email!",
                })
            );
            return;
        }

        setIsChangingEmail(true);
        try {
            const res = await authApi.requestEmailChange({
                newEmail: trimmedEmail,
                currentPassword: emailPasswordConfirm,
            });
            setPendingNewEmail(res?.pendingEmail || trimmedEmail);
            setNewEmail("");
            setEmailPasswordConfirm("");
            setEmailSuccessMsg(
                t("settings.account.updateEmailSuccessMsg", {
                    defaultValue: "Đã gửi liên kết xác nhận đến email mới! Vui lòng kiểm tra hộp thư để hoàn tất thay đổi.",
                })
            );
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.account.updateEmailErrorMsg", {
                          defaultValue: "Không thể yêu cầu đổi email. Vui lòng kiểm tra lại mật khẩu hoặc địa chỉ email.",
                      });
            setEmailErrorMsg(message);
        } finally {
            setIsChangingEmail(false);
        }
    };

    const handleCancelEmailChange = async () => {
        setIsCancellingEmailChange(true);
        setEmailErrorMsg(null);
        setEmailSuccessMsg(null);
        try {
            await authApi.cancelEmailChange();
            setPendingNewEmail(null);
            setEmailSuccessMsg(t("settings.account.cancelEmailChangeSuccess", { defaultValue: "Đã hủy yêu cầu đổi địa chỉ email." }));
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.account.cancelEmailChangeError", { defaultValue: "Không thể hủy yêu cầu đổi email." });
            setEmailErrorMsg(message);
        } finally {
            setIsCancellingEmailChange(false);
        }
    };

    const handleSendVerificationEmail = async () => {
        const emailToSend = (displayEmail || user?.email || "").trim();
        if (!emailToSend) {
            setEmailErrorMsg(t("settings.account.emailNotFound", { defaultValue: "Không tìm thấy địa chỉ email." }));
            return;
        }

        setIsSendingVerifyEmail(true);
        setEmailErrorMsg(null);
        setEmailSuccessMsg(null);
        try {
            const res = await authApi.resendVerification({ email: emailToSend });
            setEmailPendingVerify(true);
            setEmailSuccessMsg(
                res?.message ||
                    t("settings.account.verifyEmailSentMsg", {
                        defaultValue: "Đã gửi email xác thực! Vui lòng kiểm tra hộp thư của bạn.",
                    })
            );
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.account.sendVerificationFailed", {
                          defaultValue: "Không thể gửi email xác thực. Vui lòng thử lại sau.",
                      });
            setEmailErrorMsg(message);
        } finally {
            setIsSendingVerifyEmail(false);
        }
    };

    const handleConfirmVerification = async () => {
        setIsCheckingVerify(true);
        setEmailErrorMsg(null);
        try {
            const profile = await profilesApi.getMyProfile();
            if (profile) {
                queryClient.setQueryData(QUERY_KEYS.myProfile, profile);
            }
            const verified = Boolean(profile?.isVerified || (profile as { isEmailVerified?: boolean })?.isEmailVerified);
            if (verified) {
                if (user) updateUser({ isVerified: true });
                setEmailPendingVerify(false);
                setEmailSuccessMsg(t("settings.account.verifySuccessMsg", { defaultValue: "Email của bạn đã được xác minh thành công!" }));
            } else {
                setEmailErrorMsg(
                    t("settings.account.verifyNotConfirmedYet", {
                        defaultValue: "Tài khoản chưa được xác minh trên hệ thống. Vui lòng nhấp vào liên kết trong email trước.",
                    })
                );
            }
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.account.verifyCheckFailed", { defaultValue: "Không thể kiểm tra trạng thái xác minh." });
            setEmailErrorMsg(message);
        } finally {
            setIsCheckingVerify(false);
        }
    };

    // Danger zone
    const [dangerModal, setDangerModal] = useState<DangerModalState>({
        open: false,
        type: null,
        confirmText: "",
    });
    const [dangerAlertMsg, setDangerAlertMsg] = useState<string | null>(null);
    const [, setDangerLoading] = useState(false);

    const handleConfirmDangerAction = async () => {
        if (dangerModal.type === "deactivate") {
            if (!isDangerConfirmationValid("deactivate", dangerModal.confirmText)) {
                setDangerAlertMsg(
                    t("settings.danger.deactivateMatchError", {
                        defaultValue: 'Vui lòng gõ chính xác cụm từ "TAM NGUNG" hoặc "DEACTIVATE"!',
                    })
                );
                return;
            }
            try {
                setDangerLoading(true);
                await profilesApi.toggleArchived(true);
                setDangerModal({ open: false, type: null, confirmText: "" });
                setDangerAlertMsg(null);
                await logout();
                navigate({ to: "/auth" });
            } catch (err: unknown) {
                setDangerAlertMsg((err as { message?: string })?.message || "Không thể tạm ngưng tài khoản. Vui lòng thử lại.");
            } finally {
                setDangerLoading(false);
            }
        } else if (dangerModal.type === "delete") {
            if (!isDangerConfirmationValid("delete", dangerModal.confirmText)) {
                setDangerAlertMsg(
                    t("settings.danger.deleteMatchError", {
                        defaultValue: 'Vui lòng gõ chính xác cụm từ "XOA TAI KHOAN" hoặc "DELETE ACCOUNT"!',
                    })
                );
                return;
            }
            try {
                setDangerLoading(true);
                await profilesApi.deleteMe();
                setDangerModal({ open: false, type: null, confirmText: "" });
                setDangerAlertMsg(null);
                await logout();
                navigate({ to: "/auth" });
            } catch (err: unknown) {
                setDangerAlertMsg((err as { message?: string })?.message || "Không thể xóa tài khoản. Vui lòng thử lại.");
            } finally {
                setDangerLoading(false);
            }
        }
    };

    return {
        remoteSessions,
        sessionsLoading,
        revokingSessionId,
        isRevokingAll,
        handleRevokeSession,
        handleRevokeAllOtherSessions,
        isEmailVerified,
        displayEmail,
        emailPendingVerify,
        isSendingVerifyEmail,
        isCheckingVerify,
        pendingNewEmail,
        isChangingEmail,
        isCancellingEmailChange,
        newEmail,
        setNewEmail,
        emailPasswordConfirm,
        setEmailPasswordConfirm,
        emailSuccessMsg,
        emailErrorMsg,
        handleChangeEmailSubmit,
        handleCancelEmailChange,
        handleSendVerificationEmail,
        handleConfirmVerification,
        changePwdState,
        setChangePwdState,
        changePwdLoading,
        changePwdError,
        changePwdSuccess,
        handleChangePasswordSubmit,
        dangerModal,
        setDangerModal,
        dangerAlertMsg,
        setDangerAlertMsg,
        handleConfirmDangerAction,
    };
}
