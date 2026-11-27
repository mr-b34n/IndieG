import React, { useEffect, useState } from "react";
import { feedbackApi } from "@/shared/api";
import type { FeedbackDto } from "@/shared/api/types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

export function useFeedbackSettings(isLoggedIn: boolean, isFeedbackTabActive: boolean, t: TranslateFn) {
    const [feedbackType, setFeedbackType] = useState<"bug" | "idea">("bug");
    const [feedbackTitle, setFeedbackTitle] = useState("");
    const [feedbackDescription, setFeedbackDescription] = useState("");
    const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
    const [isFeedbackSuccess, setIsFeedbackSuccess] = useState(false);
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [myFeedbacks, setMyFeedbacks] = useState<FeedbackDto[]>([]);
    const [isLoadingMyFeedbacks, setIsLoadingMyFeedbacks] = useState(false);

    useEffect(() => {
        if (!isLoggedIn || !isFeedbackTabActive) return;
        let cancelled = false;
        void Promise.resolve()
            .then(() => {
                if (cancelled) return null;
                setIsLoadingMyFeedbacks(true);
                return feedbackApi.getMine({ page: 1, limit: 20 });
            })
            .then((res) => {
                if (!cancelled && res && Array.isArray(res.data)) {
                    setMyFeedbacks(res.data);
                }
            })
            .catch(() => {
                // Non-critical
            })
            .finally(() => {
                if (!cancelled) setIsLoadingMyFeedbacks(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isLoggedIn, isFeedbackTabActive]);

    const handleSubmitFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedbackError(null);
        setIsFeedbackSuccess(false);

        const title = feedbackTitle.trim();
        const description = feedbackDescription.trim();
        if (title.length < 4) {
            setFeedbackError(t("settings.feedback.titleTooShort", { defaultValue: "Tiêu đề cần ít nhất 4 ký tự." }));
            return;
        }
        if (description.length < 10) {
            setFeedbackError(t("settings.feedback.descTooShort", { defaultValue: "Nội dung mô tả cần ít nhất 10 ký tự." }));
            return;
        }

        setIsSubmittingFeedback(true);
        try {
            const created = await feedbackApi.create({ type: feedbackType, title, description });
            setIsFeedbackSuccess(true);
            setFeedbackTitle("");
            setFeedbackDescription("");
            if (isLoggedIn && created) {
                setMyFeedbacks((prev) => [created, ...prev]);
            }
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : t("settings.feedback.submitError", {
                          defaultValue: "Không thể gửi phản hồi lúc này. Vui lòng thử lại sau.",
                      });
            setFeedbackError(message);
        } finally {
            setIsSubmittingFeedback(false);
        }
    };

    return {
        feedbackType,
        setFeedbackType,
        feedbackTitle,
        setFeedbackTitle,
        feedbackDescription,
        setFeedbackDescription,
        isSubmittingFeedback,
        isFeedbackSuccess,
        feedbackError,
        myFeedbacks,
        isLoadingMyFeedbacks,
        handleSubmitFeedback,
    };
}
