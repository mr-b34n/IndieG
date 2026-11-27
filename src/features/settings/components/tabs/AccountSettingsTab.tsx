import React from "react";
import { CheckCircle as CheckCircle2, WarningCircle as AlertCircle } from "@phosphor-icons/react";
import type { UserSessionDto, UserSessionsResponseDto } from "@/shared/api/types";
import { EmailManagementCard } from "./account/EmailManagementCard";
import { PasswordManagementCard } from "./account/PasswordManagementCard";
import { ActiveSessionsSection } from "./account/ActiveSessionsSection";
import { DangerZoneSection, type DangerModalState } from "./account/DangerZoneSection";

interface AccountSettingsTabProps {
    isEmailVerified: boolean;
    emailPendingVerify: boolean;
    isSendingVerifyEmail: boolean;
    isCheckingVerify: boolean;
    displayEmail: string;
    authLoading: boolean;
    authUserId?: string;
    emailSuccessMsg: string | null;
    emailErrorMsg: string | null;
    pendingNewEmail?: string | null;
    isChangingEmail?: boolean;
    isCancellingEmailChange?: boolean;
    newEmail: string;
    emailPasswordConfirm: string;
    onNewEmailChange: (val: string) => void;
    onEmailPasswordConfirmChange: (val: string) => void;
    onConfirmVerification: () => void;
    onSendVerificationEmail: () => void;
    onChangeEmailSubmit: (e: React.FormEvent) => void;
    onCancelEmailChange?: () => void;
    changePwdState: { currentPassword: string; newPassword: string; confirmPassword: string };
    changePwdLoading: boolean;
    changePwdError: string | null;
    changePwdSuccess: string | null;
    onChangePwdStateChange: (state: { currentPassword: string; newPassword: string; confirmPassword: string }) => void;
    onChangePasswordSubmit: (e: React.FormEvent) => void;
    remoteSessions: UserSessionDto[] | UserSessionsResponseDto | { data?: UserSessionDto[] } | undefined;
    sessionsLoading: boolean;
    revokingSessionId: string | null;
    isRevokingAll: boolean;
    onRevokeSession: (sessionId: string) => void;
    onRevokeAllOtherSessions: () => void;
    dangerModal: DangerModalState;
    dangerAlertMsg: string | null;
    onOpenDangerModal: (type: "deactivate" | "delete") => void;
    onCloseDangerModal: () => void;
    onConfirmTextChange: (text: string) => void;
    onConfirmDangerAction: () => void;
}

export function AccountSettingsTab({
    isEmailVerified,
    emailPendingVerify,
    isSendingVerifyEmail,
    isCheckingVerify,
    displayEmail,
    authLoading,
    authUserId,
    emailSuccessMsg,
    emailErrorMsg,
    pendingNewEmail,
    isChangingEmail = false,
    isCancellingEmailChange = false,
    newEmail,
    emailPasswordConfirm,
    onNewEmailChange,
    onEmailPasswordConfirmChange,
    onConfirmVerification,
    onSendVerificationEmail,
    onChangeEmailSubmit,
    onCancelEmailChange,
    changePwdState,
    changePwdLoading,
    changePwdError,
    changePwdSuccess,
    onChangePwdStateChange,
    onChangePasswordSubmit,
    remoteSessions,
    sessionsLoading,
    revokingSessionId,
    isRevokingAll,
    onRevokeSession,
    onRevokeAllOtherSessions,
    dangerModal,
    dangerAlertMsg,
    onOpenDangerModal,
    onCloseDangerModal,
    onConfirmTextChange,
    onConfirmDangerAction,
}: AccountSettingsTabProps) {
    return (
        <div className="space-y-8 animate-tab-enter">
            {emailSuccessMsg && (
                <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl text-xs font-bold flex items-center gap-2.5 animate-fade-in shadow-xs">
                    <CheckCircle2 className="size-4.5 shrink-0" />
                    <span>{emailSuccessMsg}</span>
                </div>
            )}

            {emailErrorMsg && (
                <div className="p-4 bg-rose-500/10 text-rose-400 rounded-2xl text-xs font-bold flex items-center gap-2.5 animate-fade-in shadow-xs">
                    <AlertCircle className="size-4.5 shrink-0" />
                    <span>{emailErrorMsg}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <EmailManagementCard
                    isEmailVerified={isEmailVerified}
                    emailPendingVerify={emailPendingVerify}
                    isSendingVerifyEmail={isSendingVerifyEmail}
                    isCheckingVerify={isCheckingVerify}
                    displayEmail={displayEmail}
                    authLoading={authLoading}
                    pendingNewEmail={pendingNewEmail}
                    isChangingEmail={isChangingEmail}
                    isCancellingEmailChange={isCancellingEmailChange}
                    newEmail={newEmail}
                    emailPasswordConfirm={emailPasswordConfirm}
                    onNewEmailChange={onNewEmailChange}
                    onEmailPasswordConfirmChange={onEmailPasswordConfirmChange}
                    onConfirmVerification={onConfirmVerification}
                    onSendVerificationEmail={onSendVerificationEmail}
                    onChangeEmailSubmit={onChangeEmailSubmit}
                    onCancelEmailChange={onCancelEmailChange}
                />

                <PasswordManagementCard
                    changePwdState={changePwdState}
                    changePwdLoading={changePwdLoading}
                    changePwdError={changePwdError}
                    changePwdSuccess={changePwdSuccess}
                    onChangePwdStateChange={onChangePwdStateChange}
                    onChangePasswordSubmit={onChangePasswordSubmit}
                />
            </div>

            <ActiveSessionsSection
                authUserId={authUserId}
                remoteSessions={remoteSessions}
                sessionsLoading={sessionsLoading}
                revokingSessionId={revokingSessionId}
                isRevokingAll={isRevokingAll}
                onRevokeSession={onRevokeSession}
                onRevokeAllOtherSessions={onRevokeAllOtherSessions}
            />

            <DangerZoneSection
                dangerModal={dangerModal}
                dangerAlertMsg={dangerAlertMsg}
                onOpenDangerModal={onOpenDangerModal}
                onCloseDangerModal={onCloseDangerModal}
                onConfirmTextChange={onConfirmTextChange}
                onConfirmDangerAction={onConfirmDangerAction}
            />
        </div>
    );
}
