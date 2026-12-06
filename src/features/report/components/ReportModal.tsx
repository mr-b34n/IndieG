import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { X as faXmark, CheckCircle as faCheckCircle, Warning as faTriangleExclamation } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useAuthStore } from "@/features/auth";
import { type ReportModalProps } from "../types";
import { REPORT_REASONS } from "../constants";
import { useCreateReportMutation } from "@/shared/api/useQueries";
import { useRegisterOverlay } from "@/shared/utils/overlayManager";

const REPORT_DETAILS_MIN = 6;
const REPORT_DETAILS_MAX = 2000;

export const ReportModal = ({ postId, targetType, targetId, author, onClose }: ReportModalProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const displayAuthor = author || t("report.defaultAuthor");
    const [selectedReason, setSelectedReason] = useState<string>("");
    const [details, setDetails] = useState("");
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const createReportMutation = useCreateReportMutation();

    const rawId = targetId !== undefined ? String(targetId) : String(postId ?? "");
    const resolvedTargetType: "post" | "comment" =
        targetType ?? (rawId.startsWith("comment-") ? "comment" : "post");
    const resolvedTargetId = rawId.replace(/^comment-/, "");

    useRegisterOverlay({
        id: `report-modal-${resolvedTargetType}-${resolvedTargetId}`,
        isOpen: true,
        onClose,
        priority: 120,
    });

    const trimmedDetails = details.trim();
    const isDetailsValid =
        (trimmedDetails.length === 0 || trimmedDetails.length >= REPORT_DETAILS_MIN) &&
        trimmedDetails.length <= REPORT_DETAILS_MAX;

    const handleSubmit = async () => {
        if (!selectedReason || !isDetailsValid || createReportMutation.isPending) return;
        const authState = useAuthStore.getState();
        if (!authState.user) {
            onClose();
            navigate({ to: "/auth" });
            return;
        }
        if (!authState.requireVerifiedEmail(t("report.actionSubmit"))) return;

        setSubmitError(null);
        try {
            await createReportMutation.mutateAsync({
                targetType: resolvedTargetType,
                targetId: resolvedTargetId,
                reason: selectedReason,
                ...(trimmedDetails ? { description: trimmedDetails } : {}),
            });
            setIsSubmitted(true);
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t("report.submitFailed");
            setSubmitError(msg);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-200 flex items-center justify-center animate-fade-in px-4"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
        >
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                }}
            />

            <div className="relative w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up">
                <div className="flex flex-row items-center justify-between px-5 py-4 border-b border-border bg-surface-hover/30">
                    <h3 className="font-bold text-lg text-text">
                        {resolvedTargetType === "comment" ? t("report.reportComment") : t("report.reportPost")}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("common.close")}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text transition-colors cursor-pointer"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                {isSubmitted ? (
                    <div className="flex flex-col items-center justify-center p-8 gap-4">
                        <FontAwesomeIcon icon={faCheckCircle} className="text-5xl text-success-500" />
                        <h4 className="font-bold text-xl text-text">{t("report.reportSubmitted")}</h4>
                        <p className="text-center text-text-muted text-sm">
                            {t("report.reportSubmittedDesc")}
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col p-5 gap-5">
                        <div>
                            <p className="text-sm text-text-muted mb-3">
                                {resolvedTargetType === "comment"
                                    ? t("report.reportingCommentBy", { author: displayAuthor })
                                    : t("report.reportingPostBy", { author: displayAuthor })}
                            </p>
                            <div className="flex flex-col gap-2">
                                {REPORT_REASONS.map((reason) => (
                                    <label
                                        key={reason.key}
                                        className="flex items-center gap-3 cursor-pointer group"
                                        onClick={() => setSelectedReason(reason.value)}
                                    >
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${selectedReason === reason.value ? "border-primary bg-primary" : "border-border group-hover:border-primary/50"}`}>
                                            {selectedReason === reason.value && <div className="w-2 h-2 bg-white rounded-full" />}
                                        </div>
                                        <span className={`text-sm ${selectedReason === reason.value ? "text-text font-medium" : "text-text-muted group-hover:text-text"}`}>
                                            {t(reason.key)}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-semibold text-text">{t("report.additionalDetails")}</label>
                            <textarea
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder={t("report.provideExtraContext")}
                                className="w-full bg-surface-hover border border-border rounded-xl p-3 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-none h-24"
                            />
                            {trimmedDetails.length > 0 && trimmedDetails.length < REPORT_DETAILS_MIN && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t("report.detailsMinLenError", { min: REPORT_DETAILS_MIN, current: trimmedDetails.length })}</span>
                                </p>
                            )}
                            {trimmedDetails.length > REPORT_DETAILS_MAX && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t("report.detailsMaxLenError", { max: REPORT_DETAILS_MAX })}</span>
                                </p>
                            )}
                        </div>

                        {submitError && (
                            <p className="text-xs text-rose-500 font-medium flex items-center gap-1.5 bg-rose-500/10 px-3 py-2 rounded-lg">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <span>{submitError}</span>
                            </p>
                        )}

                        <div className="flex flex-row gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={createReportMutation.isPending}
                                className="flex-1 py-2.5 rounded-full font-semibold text-sm text-text bg-surface-hover hover:bg-border transition-colors cursor-pointer"
                            >
                                {t("report.cancel")}
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSubmit()}
                                disabled={!selectedReason || !isDetailsValid || createReportMutation.isPending}
                                className={`flex-1 py-2.5 rounded-full font-semibold text-sm transition-colors ${selectedReason && isDetailsValid && !createReportMutation.isPending
                                    ? "bg-accent-500 text-white hover:bg-accent-600 shadow-sm cursor-pointer"
                                    : "bg-surface-hover text-text-faint cursor-not-allowed"
                                    }`}
                            >
                                {createReportMutation.isPending
                                    ? t("report.submitting")
                                    : t("report.submitReport")}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};
