import React, { useEffect, useState } from "react";
import { feedbackApi } from "@/shared/api";
import type { FeedbackDto } from "@/shared/api/types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

export const FEEDBACK_TITLE_MIN = 4;
export const FEEDBACK_TITLE_MAX = 200;
export const FEEDBACK_DESC_MIN = 10;
export const FEEDBACK_DESC_MAX = 3000;
const FEEDBACK_PAGE_LIMIT = 20;

export function useFeedbackSettings(isLoggedIn: boolean, isFeedbackTabActive: boolean, t: TranslateFn) {
    const [feedbackType, setFeedbackType] = useState<"bug" | "idea">("bug");
    const [feedbackTitle, setFeedbackTitle] = useState("");
    const [feedbackDescription, setFeedbackDescription] = useState("");
    const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
    const [isFeedbackSuccess, setIsFeedbackSuccess] = useState(false);
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [myFeedbacks, setMyFeedbacks] = useState<FeedbackDto[]>([]);
    const [isLoadingMyFeedbacks, setIsLoadingMyFeedbacks] = useState(false);
    const [feedbackHistoryError, setFeedbackHistoryError] = useState<string | null>(null);
    const [feedbackPage, setFeedbackPage] = useState(1);
    const [hasMoreFeedbacks, setHasMoreFeedbacks] = useState(false);
    const [prevIsActive, setPrevIsActive] = useState(isFeedbackTabActive);

    if (prevIsActive !== isFeedbackTabActive) {
        setPrevIsActive(isFeedbackTabActive);
        if (!isFeedbackTabActive) {
            if (isFeedbackSuccess) setIsFeedbackSuccess(false);
            if (feedbackError) setFeedbackError(null);
        }
    }

    useEffect(() => {
        if (!isFeedbackTabActive || !isLoggedIn) return;
        let cancelled = false;
        void Promise.resolve()
            .then(() => {
                if (cancelled) return null;
                setIsLoadingMyFeedbacks(true);
                setFeedbackHistoryError(null);
                return feedbackApi.getMine({ page: 1, limit: FEEDBACK_PAGE_LIMIT });
            })
            .then((res) => {
                if (!cancelled && res && Array.isArray(res.data)) {
                    setMyFeedbacks(res.data);
                    setFeedbackPage(1);
                    setHasMoreFeedbacks(
                        Boolean(res.meta?.totalPages ? res.meta.page < res.meta.totalPages : res.data.length >= FEEDBACK_PAGE_LIMIT)
                    );
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setFeedbackHistoryError(
                        t("settings.feedback.historyLoadError", {
                            defaultValue: "Không thể tải lịch sử phản hồi lúc này.",
                        })
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setIsLoadingMyFeedbacks(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isLoggedIn, isFeedbackTabActive, t]);

    const handleFeedbackTypeChange = (type: "bug" | "idea") => {
        setFeedbackType(type);
        if (isFeedbackSuccess) setIsFeedbackSuccess(false);
        if (feedbackError) setFeedbackError(null);
    };

    const handleFeedbackTitleChange = (val: string) => {
        setFeedbackTitle(val.slice(0, FEEDBACK_TITLE_MAX));
        if (isFeedbackSuccess) setIsFeedbackSuccess(false);
        if (feedbackError) setFeedbackError(null);
    };

    const handleFeedbackDescriptionChange = (val: string) => {
        setFeedbackDescription(val.slice(0, FEEDBACK_DESC_MAX));
        if (isFeedbackSuccess) setIsFeedbackSuccess(false);
        if (feedbackError) setFeedbackError(null);
    };

    const handleLoadMoreFeedbacks = async () => {
        if (!isLoggedIn || isLoadingMyFeedbacks || !hasMoreFeedbacks) return;
        const nextPage = feedbackPage + 1;
        setIsLoadingMyFeedbacks(true);
        setFeedbackHistoryError(null);
        try {
            const res = await feedbackApi.getMine({ page: nextPage, limit: FEEDBACK_PAGE_LIMIT });
            if (res && Array.isArray(res.data)) {
                setMyFeedbacks((prev) => {
                    const seen = new Set(prev.map((item) => item.id));
                    return [...prev, ...res.data.filter((item) => !seen.has(item.id))];
                });
                setFeedbackPage(nextPage);
                setHasMoreFeedbacks(
                    Boolean(res.meta?.totalPages ? res.meta.page < res.meta.totalPages : res.data.length >= FEEDBACK_PAGE_LIMIT)
                );
            }
        } catch {
            setFeedbackHistoryError(
                t("settings.feedback.historyLoadError", {
                    defaultValue: "Không thể tải thêm lịch sử phản hồi.",
                })
            );
        } finally {
            setIsLoadingMyFeedbacks(false);
        }
    };

    const handleSubmitFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingFeedback) return;
        setFeedbackError(null);
        setIsFeedbackSuccess(false);

        const title = feedbackTitle.trim();
        const description = feedbackDescription.trim();
        if (title.length < FEEDBACK_TITLE_MIN) {
            setFeedbackError(t("settings.feedback.titleTooShort", { defaultValue: "Tiêu đề cần ít nhất 4 ký tự." }));
            return;
        }
        if (title.length > FEEDBACK_TITLE_MAX) {
            setFeedbackError(t("settings.feedback.titleTooLong", { defaultValue: "Tiêu đề tối đa 200 ký tự." }));
            return;
        }
        if (description.length < FEEDBACK_DESC_MIN) {
            setFeedbackError(t("settings.feedback.descTooShort", { defaultValue: "Nội dung mô tả cần ít nhất 10 ký tự." }));
            return;
        }
        if (description.length > FEEDBACK_DESC_MAX) {
            setFeedbackError(t("settings.feedback.descTooLong", { defaultValue: "Nội dung mô tả tối đa 3000 ký tự." }));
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
        handleFeedbackTypeChange,
        feedbackTitle,
        handleFeedbackTitleChange,
        feedbackDescription,
        handleFeedbackDescriptionChange,
        isSubmittingFeedback,
        isFeedbackSuccess,
        feedbackError,
        myFeedbacks,
        isLoadingMyFeedbacks,
        feedbackHistoryError,
        hasMoreFeedbacks,
        handleLoadMoreFeedbacks,
        handleSubmitFeedback,
    };
}
