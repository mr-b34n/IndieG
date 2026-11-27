import { useEffect, useRef, useState, useMemo } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import {
    Image as faImage,
    Smiley as faFaceSmile,
    Lock as faLock,
    Shield as faShieldHalved,
    Warning as faTriangleExclamation,
    CircleNotch as faSpinner,
    Chats as faCommentsIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { getActiveMentionQuery, insertMentionIntoText, type ActiveMentionMatch } from "@/shared/components/ui/mentionUtils";
import {
    MentionSuggestionsPopover,
    useMentionCandidates,
    type MentionCandidate,
} from "@/shared/components/ui/MentionSuggestionsPopover";
import { useAuthStore } from "@/features/auth";
import { usePostsStore } from "../store/usePostsStore";
import { getCurrentAuthor } from "../helpers/getCurrentAuthor";
import {
    saveCommentDraft,
    loadCommentDraft,
    clearCommentDraft,
} from "../helpers/draftStorage";
import EmojiBox from "@/shared/components/ui/EmojiBox";
import {
    useCommentsQuery,
    useCreateCommentMutation,
    useUpdateCommentMutation,
    useDeleteCommentMutation,
} from "@/shared/api/useQueries";
import type { CommentData, CommentSectionProps } from "./comments/types";
import { extractCommentList, mapCommentEntityToCommentData, sortComments } from "./comments/commentHelpers";
import {
    useCommentImageAttachment,
    CommentImageInput,
    CommentImagePreview,
} from "./comments/CommentImageAttachment";
import { CommentItem } from "./comments/CommentItem";

export type { CommentData };

export const CommentSection = ({ postId }: CommentSectionProps) => {
    const { t } = useTranslation();
    const [showMainEmoji, setShowMainEmoji] = useState(false);
    const post = usePostsStore((state) => state.getPostById(postId));
    const isCommentsAllowed = post?.allowComments !== false;
    const [commentText, setCommentText] = useState("");
    const [mainMention, setMainMention] = useState<ActiveMentionMatch | null>(null);
    const [mainMentionIdx, setMainMentionIdx] = useState(0);
    const { candidates: mainMentionCandidates, loading: mainMentionLoading } = useMentionCandidates(
        mainMention ? mainMention.query : null
    );
    const [sortBy, setSortBy] = useState<"top" | "newest">("top");
    const mainTextareaRef = useRef<HTMLTextAreaElement>(null);
    const mainImage = useCommentImageAttachment();
    const user = useAuthStore((state) => state.user);
    const userId = user?.id ? String(user.id) : undefined;
    const openVerifyModal = useAuthStore((state) => state.openVerifyModal);
    const isLoggedIn = !!user;
    const navigate = useNavigate();
    const loadedMainDraftKeyRef = useRef<string | null>(null);

    // Restore user's main comment draft for this post from localStorage
    useEffect(() => {
        if (!userId) {
            loadedMainDraftKeyRef.current = null;
            return;
        }
        const scopeKey = `${userId}:${String(postId)}`;
        if (loadedMainDraftKeyRef.current === scopeKey) return;
        loadedMainDraftKeyRef.current = scopeKey;
        const saved = loadCommentDraft(userId, postId);
        setCommentText(saved);
    }, [userId, postId]);

    // Debounced auto-save of user's main comment draft to localStorage
    useEffect(() => {
        if (!userId) return;
        const scopeKey = `${userId}:${String(postId)}`;
        if (loadedMainDraftKeyRef.current !== scopeKey) return;
        const timer = window.setTimeout(() => {
            saveCommentDraft(userId, postId, commentText);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [userId, postId, commentText]);

    // TanStack Query for Comments with limit = 6 (between 5 and 7)
    const [commentLimit, setCommentLimit] = useState(6);
    const { data: remoteCommentsData, isLoading: isCommentsLoading, isFetching: isCommentsFetching } = useCommentsQuery(postId, 1, commentLimit);
    const createCommentMutation = useCreateCommentMutation();
    const updateCommentMutation = useUpdateCommentMutation();
    const deleteCommentMutation = useDeleteCommentMutation();
    
    const [userComments, setUserComments] = useState<CommentData[]>([]);

    const baseComments: CommentData[] = useMemo(() => {
        if (!remoteCommentsData) return [];
        const rawList = extractCommentList(remoteCommentsData);
        return rawList.map(mapCommentEntityToCommentData);
    }, [remoteCommentsData]);

    const comments = useMemo(() => {
        const result = [...baseComments];
        userComments.forEach((uc) => {
            const existsIndex = result.findIndex((c) => String(c.id) === String(uc.id));
            if (existsIndex >= 0) {
                result[existsIndex] = uc;
            } else {
                result.push(uc);
            }
        });
        return result;
    }, [baseComments, userComments]);

    const setComments = setUserComments;

    const [orderState, setOrderState] = useState<{
        ids: Array<string | number>;
        sortBy: typeof sortBy;
        postId: string | number;
    }>({ ids: [], sortBy, postId });

    const displayedComments = useMemo(() => {
        const isReset = orderState.sortBy !== sortBy || orderState.postId !== postId;
        if (isReset) {
            return sortComments(comments, sortBy);
        }

        const currentMap = new Map(comments.map((c) => [String(c.id), c]));
        const preserved: CommentData[] = [];

        for (const id of orderState.ids) {
            const item = currentMap.get(String(id));
            if (item) {
                preserved.push(item);
                currentMap.delete(String(id));
            }
        }

        // Remaining comments are newly fetched via pagination or newly added
        const newComments = Array.from(currentMap.values());

        // Append newly loaded comments to the end of the existing list
        const combined = [...preserved, ...newComments];
        const pinnedList = combined.filter((c) => c.pinned);
        const unpinnedList = combined.filter((c) => !c.pinned);
        return [...pinnedList, ...unpinnedList];
    }, [comments, sortBy, postId, orderState]);

    const nextDisplayedIds = displayedComments.map((c) => c.id);
    const hasOrderChanged =
        orderState.sortBy !== sortBy ||
        orderState.postId !== postId ||
        nextDisplayedIds.length !== orderState.ids.length ||
        nextDisplayedIds.some((id, idx) => String(id) !== String(orderState.ids[idx]));
    if (hasOrderChanged) {
        setOrderState({ ids: nextDisplayedIds, sortBy, postId });
    }

    const mainMentionResetKey = `${mainMention?.query ?? ""}:${mainMentionCandidates.length}`;
    const [prevMainMentionResetKey, setPrevMainMentionResetKey] = useState(mainMentionResetKey);
    if (mainMentionResetKey !== prevMainMentionResetKey) {
        setPrevMainMentionResetKey(mainMentionResetKey);
        setMainMentionIdx(0);
    }

    const handleSelectMainMention = (candidate: MentionCandidate) => {
        if (!mainMention) return;
        const { nextText, nextCursorPos } = insertMentionIntoText(
            commentText,
            mainMention.startIndex,
            mainMention.endIndex,
            candidate.username
        );
        setCommentText(nextText);
        setMainMention(null);
        requestAnimationFrame(() => {
            if (mainTextareaRef.current) {
                mainTextareaRef.current.focus();
                mainTextareaRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
            }
        });
    };

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setCommentText(val);
        setMainMention(getActiveMentionQuery(val, e.target.selectionStart ?? val.length));
        e.target.style.height = "auto";
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    
    const addReplyToTree = (
        list: CommentData[],
        parentId: string | number,
        newReply: CommentData
    ): CommentData[] => {
        return list.map((cmt) => {
            if (String(cmt.id) === String(parentId)) {
                const existingReplies = cmt.replies || [];
                return {
                    ...cmt,
                    replyCount: (cmt.replyCount ?? existingReplies.length) + 1,
                    replies: [...existingReplies, newReply],
                };
            }
            if (cmt.replies && cmt.replies.length > 0) {
                return {
                    ...cmt,
                    replies: addReplyToTree(cmt.replies, parentId, newReply),
                };
            }
            return cmt;
        });
    };

    
    const requireVerifiedEmail = useAuthStore((state) => state.requireVerifiedEmail);

    const handleMainReplySubmit = async () => {
        if (!requireVerifiedEmail("gửi bình luận")) return;
        const textLen = commentText.trim().length;
        if (textLen > 0 && textLen < 6) return;
        if (textLen === 0 && !mainImage.previewUrl) return;
        if (textLen > 1000) return;
        const textContent = commentText.trim();
        const uploadedImageUrl = await mainImage.uploadForPost(postId);
        const remoteImageUrl = uploadedImageUrl && /^https?:\/\//i.test(uploadedImageUrl) ? uploadedImageUrl : undefined;
        const authorName = user?.name || user?.username || getCurrentAuthor() || "You";
        const authorAvatar =
            user?.avatarUrl ||
            user?.avatar_url ||
            (user?.user_metadata?.avatar_url as string | undefined) ||
            "";

        const tempId = `${postId}-${Date.now()}`;
        const newComment: CommentData = {
            id: tempId,
            postId: String(postId),
            authorId: user?.id ? String(user.id) : undefined,
            author: authorName,
            authorUsername: user?.username,
            authorAvatar: authorAvatar,
            content: textContent,
            timeAgo: "Vừa xong",
            score: 0,
            upvotes: 0,
            downvotes: 0,
            likes: 0,
            depth: 0,
            image: uploadedImageUrl,
        };
        setComments((prev) => [...prev, newComment]);
        setCommentText("");
        clearCommentDraft(userId, postId);
        mainImage.clear();
        if (mainTextareaRef.current) mainTextareaRef.current.style.height = "auto";

        // Optimistically increment post comment count in local store
        const currentPost = usePostsStore.getState().getPostById(postId);
        if (currentPost) {
            const currentCount = currentPost.commentsCount ?? currentPost.comments ?? 0;
            usePostsStore.getState().updatePost(postId, {
                commentsCount: currentCount + 1,
                comments: currentCount + 1,
            });
        }

        try {
            const createdRes = await createCommentMutation.mutateAsync({
                postId: String(postId),
                content: textContent || "[Ảnh đính kèm]",
                ...(remoteImageUrl ? { imageUrl: remoteImageUrl } : {}),
            });
            if (createdRes && (createdRes.id || (createdRes as unknown as { _id?: string })._id)) {
                const realId = createdRes.id || (createdRes as unknown as { _id?: string })._id!;
                setOrderState((prev) => ({
                    ...prev,
                    ids: prev.ids.map((id) => (String(id) === String(tempId) ? realId : id)),
                }));
                setComments((prev) =>
                    prev.map((c) => (c.id === tempId ? { ...c, id: realId, createdAt: createdRes.createdAt } : c))
                );
            }
        } catch {
            // Local optimistic state is already applied
        }
    };

    
    const findCommentInTree = (list: CommentData[], targetId: string | number): CommentData | null => {
        for (const item of list) {
            if (String(item.id) === String(targetId)) return item;
            if (item.replies && item.replies.length > 0) {
                const found = findCommentInTree(item.replies, targetId);
                if (found) return found;
            }
        }
        return null;
    };

    const handleAddSubReply = async (parentId: string | number, text: string, image?: string) => {
        const authorName = user?.name || user?.username || getCurrentAuthor() || "You";
        const authorAvatar =
            user?.avatarUrl ||
            user?.avatar_url ||
            (user?.user_metadata?.avatar_url as string | undefined) ||
            "";

        // Find parent to calculate next depth level (0 -> 1 -> 2, depth = 3 levels total)
        const parentComment = findCommentInTree(comments, parentId);
        const parentDepth = parentComment ? (parentComment.depth ?? 0) : 0;
        const nextDepth = Math.min(parentDepth + 1, 2);

        const tempSubId = `sub-${Date.now()}`;
        const newSubReply: CommentData = {
            id: tempSubId,
            postId: String(postId),
            parentId: String(parentId),
            authorId: user?.id ? String(user.id) : undefined,
            author: authorName,
            authorUsername: user?.username,
            authorAvatar: authorAvatar,
            content: text,
            timeAgo: "Vừa xong",
            score: 0,
            upvotes: 0,
            downvotes: 0,
            likes: 0,
            depth: nextDepth,
            image,
        };
        setComments((prev) => addReplyToTree(prev, parentId, newSubReply));

        // Optimistically increment post comment count in local store
        const currentPost = usePostsStore.getState().getPostById(postId);
        if (currentPost) {
            const currentCount = currentPost.commentsCount ?? currentPost.comments ?? 0;
            usePostsStore.getState().updatePost(postId, {
                commentsCount: currentCount + 1,
                comments: currentCount + 1,
            });
        }

        try {
            const remoteSubImageUrl = image && /^https?:\/\//i.test(image) ? image : undefined;
            const createdRes = await createCommentMutation.mutateAsync({
                postId: String(postId),
                parentId: String(parentId),
                content: text || "[Ảnh đính kèm]",
                ...(remoteSubImageUrl ? { imageUrl: remoteSubImageUrl } : {}),
            });
            if (createdRes && (createdRes.id || (createdRes as unknown as { _id?: string })._id)) {
                const realId = createdRes.id || (createdRes as unknown as { _id?: string })._id!;
                const replaceSubId = (list: CommentData[]): CommentData[] =>
                    list.map((item) => {
                        if (item.id === tempSubId) {
                            return { ...item, id: realId, createdAt: createdRes.createdAt };
                        }
                        if (item.replies && item.replies.length > 0) {
                            return { ...item, replies: replaceSubId(item.replies) };
                        }
                        return item;
                    });
                setComments((prev) => replaceSubId(prev));
            }
        } catch {
            // Local optimistic state is applied
        }
    };


    const mainTextLen = commentText.trim().length;
    const canSubmitMain = (mainTextLen >= 6 || (mainTextLen === 0 && !!mainImage.previewUrl)) && mainTextLen <= 1000;

    const removeCommentFromTree = (list: CommentData[], targetId: string | number): CommentData[] => {
        return list
            .filter((item) => item.id !== targetId)
            .map((item) => {
                if (item.replies && item.replies.length > 0) {
                    return { ...item, replies: removeCommentFromTree(item.replies, targetId) };
                }
                return item;
            });
    };

    const editCommentInTree = (list: CommentData[], targetId: string | number, newContent: string): CommentData[] => {
        return list.map((item) => {
            if (item.id === targetId) {
                return { ...item, content: newContent };
            }
            if (item.replies && item.replies.length > 0) {
                return { ...item, replies: editCommentInTree(item.replies, targetId, newContent) };
            }
            return item;
        });
    };

    const togglePinCommentInTree = (list: CommentData[], targetId: string | number): CommentData[] => {
        return list.map((item) => {
            if (item.id === targetId) {
                return { ...item, pinned: !item.pinned };
            }
            if (item.replies && item.replies.length > 0) {
                return { ...item, replies: togglePinCommentInTree(item.replies, targetId) };
            }
            return item;
        });
    };

    const handleDeleteComment = async (commentId: string | number) => {
        setComments((prev) => removeCommentFromTree(prev, commentId));
        try {
            await deleteCommentMutation.mutateAsync(String(commentId));
        } catch {
            // optimistic update already handled locally
        }
    };

    const handleEditComment = async (commentId: string | number, newContent: string) => {
        setComments((prev) => editCommentInTree(prev, commentId, newContent));
        try {
            await updateCommentMutation.mutateAsync({
                id: String(commentId),
                content: newContent,
            });
        } catch {
            // optimistic update already handled locally
        }
    };

    const handleTogglePinComment = (commentId: string | number) => {
        setComments((prev) => togglePinCommentInTree(prev, commentId));
    };

    return (
        <div className="w-full flex flex-col pt-4 mt-2 border-t border-border">
            <div className="flex items-center justify-between px-4 mb-4">
                <h3 className="font-bold text-lg text-text">
                    {t('comment.title')} <span className="text-text-muted font-normal text-base ml-1">{comments.length}</span>
                </h3>
                {comments.length > 0 && (
                    <div className="flex items-center gap-1 bg-surface-hover/70 p-1 rounded-xl border border-border/60 text-xs font-semibold">
                        <button
                            type="button"
                            onClick={() => setSortBy("top")}
                            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                                sortBy === "top" ? "bg-surface text-primary shadow-sm font-bold" : "text-text-muted hover:text-text"
                            }`}
                        >
                            <span>{t('comment.sortTop')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSortBy("newest")}
                            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
                                sortBy === "newest" ? "bg-surface text-primary shadow-sm font-bold" : "text-text-muted hover:text-text"
                            }`}
                        >
                            <span>{t('comment.sortNewest')}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="flex flex-row gap-3 px-4 mb-6">
                {!isCommentsAllowed ? (
                    <div className="w-full flex flex-col items-center justify-center p-6 bg-surface-hover/50 rounded-xl border border-border">
                        <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center text-text-muted mb-2 shadow-sm">
                            <FontAwesomeIcon icon={faLock} className="text-base" />
                        </div>
                        <p className="font-bold text-text mb-1">{t('comment.disabledTitle')}</p>
                        <p className="text-sm text-text-muted text-center">{t('comment.disabledDesc')}</p>
                    </div>
                ) : user && user.isVerified === false ? (
                    <div className="w-full flex flex-col sm:flex-row items-center justify-between p-4 bg-surface-hover/60 rounded-xl border border-amber-500/30 gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0 font-bold">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                            </div>
                            <div>
                                <p className="font-bold text-xs text-amber-500 flex items-center gap-1.5">
                                    <span>{t('feed.unverifiedEmailTitle') || "Tài khoản chưa xác thực Email"}</span>
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 font-bold">{t('feed.limitedBadge') || "LOCKED"}</span>
                                </p>
                                <p className="text-xs text-text-muted mt-0.5">{t('comment.verifyEmailDesc', { email: user.email }) || `Xác thực email (${user.email}) để gửi bình luận bài viết này.`}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => openVerifyModal(t('comment.verifyOtpPrompt') || "Vui lòng nhập mã OTP để bình luận bài viết.")}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition-colors cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5"
                        >
                            <FontAwesomeIcon icon={faShieldHalved} />
                            <span>{t('feed.verifyNow') || "Xác Thực Ngay"}</span>
                        </button>
                    </div>
                ) : isLoggedIn ? (
                    <>
                        <UserAvatar
                            src={user?.avatarUrl || user?.avatar_url}
                            name={user?.name || user?.username || getCurrentAuthor()}
                            className="w-9 h-9 sm:w-10 sm:h-10 ring-1 ring-border"
                            textClassName="text-xs sm:text-sm"
                        />
                        <div className="relative flex flex-col flex-1 gap-2 bg-surface hover:bg-surface-hover/30 border border-border/80 rounded-xl p-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all duration-200">
                            <MentionSuggestionsPopover
                                query={mainMention ? mainMention.query : null}
                                candidates={mainMentionCandidates}
                                loading={mainMentionLoading}
                                activeIndex={mainMentionIdx}
                                onSelect={handleSelectMainMention}
                                onHoverIndex={setMainMentionIdx}
                                position="above"
                            />
                            <textarea
                                ref={mainTextareaRef}
                                value={commentText}
                                onChange={handleInput}
                                onKeyUp={(e) => {
                                    const target = e.currentTarget;
                                    setMainMention(getActiveMentionQuery(target.value, target.selectionStart ?? target.value.length));
                                }}
                                onBlur={() => {
                                    window.setTimeout(() => setMainMention(null), 150);
                                }}
                                onKeyDown={(e) => {
                                    if (mainMention && mainMentionCandidates.length > 0) {
                                        if (e.key === "ArrowDown") {
                                            e.preventDefault();
                                            setMainMentionIdx((prev) => (prev + 1) % mainMentionCandidates.length);
                                            return;
                                        }
                                        if (e.key === "ArrowUp") {
                                            e.preventDefault();
                                            setMainMentionIdx((prev) => (prev - 1 + mainMentionCandidates.length) % mainMentionCandidates.length);
                                            return;
                                        }
                                        if (e.key === "Enter" || e.key === "Tab") {
                                            e.preventDefault();
                                            const chosen = mainMentionCandidates[mainMentionIdx] || mainMentionCandidates[0];
                                            if (chosen) handleSelectMainMention(chosen);
                                            return;
                                        }
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            setMainMention(null);
                                            return;
                                        }
                                    }
                                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                        e.preventDefault();
                                        if (canSubmitMain) {
                                            handleMainReplySubmit();
                                        }
                                    }
                                }}
                                placeholder={t('comment.placeholderMain')}
                                className="w-full bg-transparent text-sm sm:text-[15px] text-text placeholder:text-text-faint resize-none overflow-hidden focus:outline-none min-h-[24px]"
                                rows={1}
                            />

                            <CommentImageInput inputRef={mainImage.inputRef} onSelect={mainImage.handleSelect} />

                            {mainImage.previewUrl && (
                                <CommentImagePreview url={mainImage.previewUrl} onRemove={mainImage.clear} />
                            )}
                            {mainImage.error && (
                                <p className="text-xs text-accent-500 font-medium">{mainImage.error}</p>
                            )}

                            {commentText.trim().length > 0 && commentText.trim().length < 6 && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-1">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t('comment.minLenError', { min: 6, current: commentText.trim().length })}</span>
                                </p>
                            )}
                            {commentText.trim().length > 1000 && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-1">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t('comment.maxLenError', { max: 1000 })}</span>
                                </p>
                            )}

                            <div className="flex flex-row justify-between items-center pt-2 border-t border-border/60">
                                <div className="flex flex-row gap-1">
                                    <button
                                        type="button"
                                        onClick={mainImage.openPicker}
                                        className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:bg-surface-hover hover:text-primary transition-colors"
                                        title={t('comment.attachImage')}
                                    >
                                        <FontAwesomeIcon icon={faImage} className="text-sm" />
                                    </button>
                                    <div className="relative">
                                        <button 
                                            type="button"
                                            onClick={() => setShowMainEmoji((prev) => !prev)}
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:bg-surface-hover hover:text-primary transition-colors" 
                                            title="Add emoji"
                                        >
                                            <FontAwesomeIcon icon={faFaceSmile} className="text-sm" />
                                        </button>
                                        <EmojiBox
                                            isOpen={showMainEmoji}
                                            onClose={() => setShowMainEmoji(false)}
                                            onSelect={(_id, char) => {
                                                setCommentText((prev) => prev + char);
                                                setShowMainEmoji(false);
                                            }}
                                        />
                                    </div>
                                </div>
                                <button 
                                    onClick={handleMainReplySubmit}
                                    disabled={!canSubmitMain}
                                    className={`px-4 py-1.5 rounded-full font-bold text-sm transition-colors ${
                                        canSubmitMain 
                                        ? "bg-primary text-white hover:bg-primary-hover" 
                                        : "bg-surface-hover text-text-faint cursor-not-allowed"
                                    }`}
                                >
                                    {t('comment.replyBtn')}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="w-full flex flex-col items-center justify-center p-6 bg-surface-hover/50 rounded-xl border border-border">
                        <p className="font-semibold text-text mb-2">{t('comment.joinTitle')}</p>
                        <p className="text-sm text-text-muted mb-4">{t('comment.joinDesc')}</p>
                        <button 
                            onClick={() => navigate({ to: "/auth" })}
                            className="px-6 py-2 bg-primary text-white font-bold rounded-full hover:bg-primary-hover transition-colors shadow-sm"
                        >
                            {t('comment.loginSign')}
                        </button>
                    </div>
                )}
            </div>

            {/* List */}
            <div className="flex flex-col gap-6 px-4 pb-4">
                {isCommentsLoading ? (
                    <div className="flex flex-col gap-4 py-4">
                        <div className="flex items-center gap-3 animate-pulse">
                            <div className="w-9 h-9 rounded-full bg-surface-hover" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3.5 bg-surface-hover rounded w-1/4" />
                                <div className="h-3 bg-surface-hover rounded w-3/4" />
                            </div>
                        </div>
                        <div className="flex items-center gap-3 animate-pulse">
                            <div className="w-9 h-9 rounded-full bg-surface-hover" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3.5 bg-surface-hover rounded w-1/3" />
                                <div className="h-3 bg-surface-hover rounded w-2/3" />
                            </div>
                        </div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="w-full flex flex-col items-center justify-center py-8 px-4 text-center bg-surface-inner/40 rounded-xl border border-dashed border-border/80 my-2">
                        <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center text-text-faint mb-2">
                            <FontAwesomeIcon icon={faCommentsIcon} className="text-base" />
                        </div>
                        <p className="font-semibold text-sm text-text mb-1">
                            {t('comment.emptyTitle') || "Chưa có bình luận nào"}
                        </p>
                        <p className="text-xs text-text-muted max-w-sm">
                            {t('comment.emptyDesc') || "Hãy là người đầu tiên chia sẻ suy nghĩ và bắt đầu cuộc thảo luận!"}
                        </p>
                    </div>
                ) : (
                    <>
                        {displayedComments.map((cmt) => (
                            <CommentItem
                                key={cmt.id}
                                postId={postId}
                                comment={cmt}
                                isLoggedIn={isLoggedIn}
                                isCommentsAllowed={isCommentsAllowed}
                                sortBy={sortBy}
                                onAddReply={handleAddSubReply}
                                onDeleteComment={handleDeleteComment}
                                onEditComment={handleEditComment}
                                onTogglePinComment={handleTogglePinComment}
                            />
                        ))}

                        {(comments.length >= commentLimit || isCommentsFetching) && (
                            <div className="flex justify-center pt-3 pb-2">
                                <button
                                    type="button"
                                    onClick={() => setCommentLimit((prev) => prev + 6)}
                                    disabled={isCommentsFetching}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 rounded-full transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
                                >
                                    {isCommentsFetching ? (
                                        <>
                                            <FontAwesomeIcon icon={faSpinner} spin className="text-xs" />
                                            <span>{t('comment.loadingMore') || "Đang tải bình luận..."}</span>
                                        </>
                                    ) : (
                                        <>
                                            <FontAwesomeIcon icon={faCommentsIcon} className="text-xs" />
                                            <span>{t('comment.loadMoreComments') || "Xem thêm bình luận"}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};