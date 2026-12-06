import React, { useState } from "react";
import {
    CheckCircle as CheckCircle2,
    WarningCircle as AlertCircle,
    Key as KeyRound,
    Eye,
    EyeSlash as EyeOff,
    CircleNotch as Loader2,
} from "@phosphor-icons/react";
import { PasswordRequirements } from "@/features/auth";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { Button } from "@/shared/components/ui/button";

export interface PasswordManagementCardProps {
    isEmailVerified: boolean;
    changePwdState: { currentPassword: string; newPassword: string; confirmPassword: string };
    changePwdLoading: boolean;
    changePwdError: string | null;
    changePwdSuccess: string | null;
    onChangePwdStateChange: (state: { currentPassword: string; newPassword: string; confirmPassword: string }) => void;
    onChangePasswordSubmit: (e: React.FormEvent) => void;
}

export function PasswordManagementCard({
    isEmailVerified,
    changePwdState,
    changePwdLoading,
    changePwdError,
    changePwdSuccess,
    onChangePwdStateChange,
    onChangePasswordSubmit,
}: PasswordManagementCardProps) {
    const { t } = useTranslation();
    const [showCurrentPwd, setShowCurrentPwd] = useState(false);
    const [showNewPwd, setShowNewPwd] = useState(false);
    const [showConfirmPwd, setShowConfirmPwd] = useState(false);
    const [prevSuccess, setPrevSuccess] = useState<string | null>(null);

    if (changePwdSuccess && changePwdSuccess !== prevSuccess) {
        setPrevSuccess(changePwdSuccess);
        if (showCurrentPwd) setShowCurrentPwd(false);
        if (showNewPwd) setShowNewPwd(false);
        if (showConfirmPwd) setShowConfirmPwd(false);
    } else if (!changePwdSuccess && prevSuccess !== null) {
        setPrevSuccess(null);
    }

    const canSubmit =
        isEmailVerified &&
        !changePwdLoading &&
        Boolean(changePwdState.currentPassword.trim()) &&
        Boolean(changePwdState.newPassword) &&
        Boolean(changePwdState.confirmPassword);

    return (
        <div className="p-5 sm:p-6 rounded-2xl bg-surface-inner flex flex-col justify-between space-y-4 shadow-sm">
            <form onSubmit={onChangePasswordSubmit} className="space-y-3.5 flex flex-col h-full justify-between">
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <KeyRound className="size-4 text-primary" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-text">
                            {t("settings.account.changePasswordTitle", { defaultValue: "Đổi mật khẩu" })}
                        </span>
                    </div>

                    {!isEmailVerified && (
                        <div className="p-3 rounded-xl bg-amber-500/[0.08] text-amber-300 text-[11px] font-medium flex items-center gap-2">
                            <AlertCircle className="size-4 shrink-0" />
                            <span>
                                {t("settings.account.verifyRequiredForPwd", {
                                    defaultValue: "Vui lòng xác minh địa chỉ email trước khi đổi mật khẩu!",
                                })}
                            </span>
                        </div>
                    )}

                    {changePwdError && (
                        <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 text-xs font-bold flex items-center gap-2">
                            <AlertCircle className="size-4 shrink-0" />
                            <span>{changePwdError}</span>
                        </div>
                    )}

                    {changePwdSuccess && (
                        <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold flex items-center gap-2">
                            <CheckCircle2 className="size-4 shrink-0" />
                            <span>{changePwdSuccess}</span>
                        </div>
                    )}

                    <div className="space-y-2.5">
                        <div>
                            <label className="text-[11px] font-semibold text-text-muted block mb-1">
                                {t("settings.account.currentPasswordLabel", { defaultValue: "Mật khẩu hiện tại" })}
                            </label>
                            <div className="relative">
                                <input
                                    type={showCurrentPwd ? "text" : "password"}
                                    required
                                    disabled={!isEmailVerified || changePwdLoading}
                                    autoComplete="current-password"
                                    value={changePwdState.currentPassword}
                                    onChange={(e) =>
                                        onChangePwdStateChange({ ...changePwdState, currentPassword: e.target.value })
                                    }
                                    placeholder={t("settings.account.currentPasswordPlaceholder", { defaultValue: "Nhập mật khẩu hiện tại..." })}
                                    className="w-full bg-surface rounded-xl pl-3.5 pr-9 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary shadow-xs disabled:opacity-50"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                                    aria-label={showCurrentPwd ? "Hide current password" : "Show current password"}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                                >
                                    {showCurrentPwd ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="text-[11px] font-semibold text-text-muted block mb-1">
                                {t("settings.account.newPasswordLabel", { defaultValue: "Mật khẩu mới" })}
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPwd ? "text" : "password"}
                                    required
                                    disabled={!isEmailVerified || changePwdLoading}
                                    autoComplete="new-password"
                                    value={changePwdState.newPassword}
                                    onChange={(e) =>
                                        onChangePwdStateChange({ ...changePwdState, newPassword: e.target.value })
                                    }
                                    placeholder={t("settings.account.newPasswordPlaceholder", { defaultValue: "Mật khẩu mới..." })}
                                    className="w-full bg-surface rounded-xl pl-3.5 pr-9 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary shadow-xs disabled:opacity-50"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPwd(!showNewPwd)}
                                    aria-label={showNewPwd ? "Hide new password" : "Show new password"}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                                >
                                    {showNewPwd ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                </button>
                            </div>
                            <PasswordRequirements password={changePwdState.newPassword} className="mt-2" />
                        </div>

                        <div>
                            <label className="text-[11px] font-semibold text-text-muted block mb-1">
                                {t("settings.account.confirmNewPasswordLabel", { defaultValue: "Xác nhận mật khẩu mới" })}
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPwd ? "text" : "password"}
                                    required
                                    disabled={!isEmailVerified || changePwdLoading}
                                    autoComplete="new-password"
                                    value={changePwdState.confirmPassword}
                                    onChange={(e) =>
                                        onChangePwdStateChange({ ...changePwdState, confirmPassword: e.target.value })
                                    }
                                    placeholder={t("settings.account.confirmPasswordPlaceholder", { defaultValue: "Xác nhận lại mật khẩu mới..." })}
                                    className="w-full bg-surface rounded-xl pl-3.5 pr-9 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-1 focus:ring-primary shadow-xs disabled:opacity-50"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                                    aria-label={showConfirmPwd ? "Hide confirm password" : "Show confirm password"}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                                >
                                    {showConfirmPwd ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <Button
                    type="submit"
                    size="sm"
                    disabled={!canSubmit}
                    className="w-full mt-3 bg-primary hover:bg-primary-hover text-white font-bold shadow-md shadow-primary/20"
                >
                    {changePwdLoading ? (
                        <>
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>{t("settings.account.pwdProcessing", { defaultValue: "Đang xử lý..." })}</span>
                        </>
                    ) : (
                        <span>{t("settings.account.updatePasswordBtn", { defaultValue: "Cập nhật Mật khẩu" })}</span>
                    )}
                </Button>
            </form>
        </div>
    );
}
