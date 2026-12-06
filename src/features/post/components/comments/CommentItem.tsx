import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import {
    CaretUp as faCaretUp,
    CaretDown as faCaretDown,
    ArrowBendUpLeft as faReply,
    DotsThree as faEllipsis,
    Trash as faTrash,
    Flag as faFlag,
    Copy as faCopy,
    Check as faCheck,
    Pen as faPen,
    PushPin as faThumbtack,
    Warning as faTriangleExclamation,
    CaretUp as faChevronUp,
    CircleNotch as faSpinner,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { Lightbox } from "@/shared/components/ui/Lightbox";
import { useRegisterOverlay } from "@/shared/utils/overlayManager";
import { toast } from "@/shared/store/useToastStore";
import { useAuthStore } from "@/features/auth";
import { ReportModal } from "@/features/report";
import { getCurrentAuthor } from "../../helpers/getCurrentAuthor";
import {
    saveCommentDraft,
    loadCommentDraft,
    clearCommentDraft,
} from "../../helpers/draftStorage";
import { useReplyCommentsQuery } from "@/shared/api/useQueries";
import { votesApi } from "@/shared/api";
import { formatTimeAgo } from "@/shared/utils/formatTimeAgo";
import type { CommentData, CommentItemProps } from "./types";
import {
    applyCommentPatches,
    DELETED_COMMENT_TOMBSTONE,
    extractCommentList,
    isDeletedCommentContent,
    mapCommentEntityToCommentData,
    sortComments,
} from "./commentHelpers";
import { renderCommentContent } from "./CommentContentText";
import {
    COMMENT_MAX_LENGTH,
    COMMENT_MIN_LENGTH,
    CommentComposer,
} from "./CommentComposer";
import { useCommentImageAttachment } from "./useCommentImageAttachment";

export const CommentItem = ({
    postId,
    comment,
    isLoggedIn,
    isCommentsAllowed = true,
    sortBy = "top",
    depth = 0,
    commentPatches,
    onAddReply,
    onDeleteComment,
    onEditComment,
    onTogglePinComment,
}: CommentItemProps) => {
    const voteSyncSig = `${comment.userVote}:${comment.upvotes}:${comment.downvotes}:${comment.likes}`;
    const [voteOverride, setVoteOverride] = useState<{
        sig: string;
        userVote: number;
        upvotes: number;
        downvotes: number;
    } | null>(null);

    const activeVote = voteOverride && voteOverride.sig === voteSyncSig ? voteOverride : null;
    const liked = activeVote ? activeVote.userVote === 1 : comment.userVote === 1;
    const downvoted = activeVote ? activeVote.userVote === -1 : comment.userVote === -1;
    const likeCount = activeVote ? activeVote.upvotes : (comment.upvotes ?? comment.likes ?? 0);
    const downvoteCount = activeVote ? activeVote.downvotes : (comment.downvotes ?? 0);

    const [isReplying, setIsReplying] = useState(false);
    const [replyText, setReplyText] = useState("");
    const [isSubmittingReply, setIsSubmittingReply] = useState(false);
    const [showAllReplies, setShowAllReplies] = useState(depth > 0);
    const replyImage = useCommentImageAttachment();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const [showMenu, setShowMenu] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showImageLightbox, setShowImageLightbox] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(comment.content);
    const [copied, setCopied] = useState(false);
    const isVotingRef = useRef(false);
    const overlayId = useId();
    const isPendingComment =
        String(comment.id).startsWith("temp-root-") || String(comment.id).startsWith("sub-");

    useRegisterOverlay({
        id: `comment-menu-${overlayId}`,
        isOpen: showMenu,
        onClose: () => setShowMenu(false),
        priority: 40,
    });

    useRegisterOverlay({
        id: `comment-edit-${overlayId}`,
        isOpen: isEditing,
        onClose: () => setIsEditing(false),
        priority: 40,
    });

    // Reply comments query on demand
    const [shouldFetchReplies, setShouldFetchReplies] = useState(false);
    const [replyLimit, setReplyLimit] = useState(5);
    const parentIdStr = String(comment.id ?? "").trim();
    const { data: remoteRepliesData, isLoading: isRepliesLoading, isFetching: isRepliesFetching } = useReplyCommentsQuery(
        parentIdStr,
        undefined,
        replyLimit,
        shouldFetchReplies
    );

    const combinedReplies = useMemo(() => {
        const local = comment.replies || [];
        if (!remoteRepliesData) {
            return applyCommentPatches(local, commentPatches);
        }
        const remoteList = extractCommentList(remoteRepliesData).map((r) => mapCommentEntityToCommentData(r, depth));
        const merged = [...local];
        remoteList.forEach((r) => {
            if (!merged.some((m) => String(m.id) === String(r.id))) {
                merged.push(r);
            }
        });
        return applyCommentPatches(merged, commentPatches);
    }, [comment.replies, remoteRepliesData, depth, commentPatches]);

    const user = useAuthStore((state) => state.user);
    const currentAuthor = getCurrentAuthor();
    const isAuthor = Boolean(
        (user?.id && comment.authorId && String(user.id) === String(comment.authorId)) ||
        (user?.username && comment.authorUsername && user.username.toLowerCase() === comment.authorUsername.toLowerCase()) ||
        (currentAuthor && comment.author === currentAuthor) ||
        comment.author === "You" ||
        comment.author === t("comment.you")
    );
    const isTombstone = isDeletedCommentContent(comment.content) && !comment.image;
    const canEdit = isAuthor && !isTombstone;
    const canDelete = (isAuthor || user?.role === "admin") && !isTombstone;

    const handleAuthorClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const profileTarget = comment.authorUsername || comment.authorId || comment.author;
        if (
            profileTarget &&
            profileTarget !== "Thành viên" &&
            profileTarget !== "Member" &&
            profileTarget !== "You" &&
            profileTarget !== t("comment.memberFallback") &&
            profileTarget !== t("comment.you")
        ) {
            navigate({ to: "/profile/$userId", params: { userId: profileTarget } });
        }
    };

    const requireVerifiedEmail = useAuthStore((state) => state.requireVerifiedEmail);

    const toggleVote = async (targetVote: 1 | -1) => {
        if (isPendingComment || isVotingRef.current) return;
        if (!isLoggedIn) {
            navigate({ to: "/auth" });
            return;
        }
        const actionKey = targetVote === 1 ? "comment.actionUpvote" : "comment.actionDownvote";
        if (!requireVerifiedEmail(t(actionKey))) return;

        isVotingRef.current = true;
        const commentId = comment.id;
        const prevState = {
            sig: voteSyncSig,
            userVote: liked ? 1 : downvoted ? -1 : 0,
            upvotes: likeCount,
            downvotes: downvoteCount,
        };

        const isSameVote = (targetVote === 1 && liked) || (targetVote === -1 && downvoted);
        let nextUp = likeCount;
        let nextDown = downvoteCount;

        if (targetVote === 1) {
            if (liked) {
                nextUp = Math.max(0, likeCount - 1);
            } else {
                nextUp = likeCount + 1;
                if (downvoted) nextDown = Math.max(0, downvoteCount - 1);
            }
        } else {
            if (downvoted) {
                nextDown = Math.max(0, downvoteCount - 1);
            } else {
                nextDown = downvoteCount + 1;
                if (liked) nextUp = Math.max(0, likeCount - 1);
            }
        }

        setVoteOverride({
            sig: voteSyncSig,
            userVote: isSameVote ? 0 : targetVote,
            upvotes: nextUp,
            downvotes: nextDown,
        });

        try {
            if (isSameVote) {
                await votesApi.deleteVoteComment(commentId);
            } else {
                await votesApi.voteComment(commentId, targetVote);
            }
        } catch (err) {
            setVoteOverride(prevState);
            const message = err instanceof Error && err.message ? err.message : t("comment.voteFailed");
            toast.error(message);
        } finally {
            isVotingRef.current = false;
        }
    };

    const userId = user?.id ? String(user.id) : undefined;
    const replyHandle = comment.authorUsername || comment.author;
    const mentionPrefix = depth >= 1 ? `@${replyHandle}` : "";

    // Debounced auto-save of user's reply draft to localStorage
    useEffect(() => {
        if (!isReplying || !userId) return;
        const timer = window.setTimeout(() => {
            const trimmed = replyText.trim();
            if (!trimmed || (mentionPrefix && trimmed === mentionPrefix)) {
                clearCommentDraft(userId, postId, comment.id);
                return;
            }
            saveCommentDraft(userId, postId, replyText, comment.id);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [isReplying, userId, postId, comment.id, replyText, mentionPrefix]);

    const handleReplyClick = () => {
        if (isPendingComment) return;
        if (!isLoggedIn) {
            navigate({ to: "/auth" });
            return;
        }
        if (!requireVerifiedEmail(t("comment.actionReply"))) return;
        setIsReplying((prev) => {
            const next = !prev;
            if (next && !replyText.trim()) {
                const savedReply = loadCommentDraft(userId, postId, comment.id);
                if (savedReply) {
                    setReplyText(savedReply);
                } else if (depth >= 1) {
                    setReplyText(`@${replyHandle} `);
                }
            }
            return next;
        });
    };

    const handleSubmitSubReply = async () => {
        if (isPendingComment || isSubmittingReply) return;
        if (!requireVerifiedEmail(t("comment.actionPostComment"))) return;
        const textLen = replyText.trim().length;
        if (textLen > 0 && textLen < COMMENT_MIN_LENGTH) return;
        if (textLen === 0 && !replyImage.previewUrl) return;
        if (textLen > COMMENT_MAX_LENGTH) return;

        setIsSubmittingReply(true);
        try {
            const imageUrl = await replyImage.uploadForPost(postId);
            await onAddReply(comment.id, replyText.trim(), imageUrl);
            setReplyText("");
            clearCommentDraft(userId, postId, comment.id);
            replyImage.clear();
            setIsReplying(false);
            setShowAllReplies(true);
        } catch (err) {
            if (err instanceof Error && err.message) {
                toast.error(err.message);
            }
        } finally {
            setIsSubmittingReply(false);
        }
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(comment.content);
            setCopied(true);
            setTimeout(() => {
                setCopied(false);
                setShowMenu(false);
            }, 1500);
        } catch {
            setShowMenu(false);
        }
    };

    const handleSaveEdit = () => {
        if (!requireVerifiedEmail(t("comment.actionEdit"))) return;
        const editLen = editText.trim().length;
        if (editLen < COMMENT_MIN_LENGTH || editLen > COMMENT_MAX_LENGTH) return;
        if (onEditComment) {
            void onEditComment(comment.id, editText.trim());
        }
        setIsEditing(false);
    };

    const handleDelete = () => {
        if (!requireVerifiedEmail(t("comment.actionDelete"))) return;
        const hasReplies = (comment.replyCount ?? 0) > 0 || combinedReplies.length > 0;
        if (onDeleteComment) {
            void onDeleteComment(comment.id, hasReplies);
        }
        setShowMenu(false);
    };

    const handleTogglePin = () => {
        if (!requireVerifiedEmail(t("comment.actionPin"))) return;
        if (onTogglePinComment) {
            onTogglePinComment(comment.id);
        }
        setShowMenu(false);
    };

    const avatarSize = depth === 0 ? "w-9 h-9" : depth === 1 ? "w-7 h-7" : "w-6 h-6";
    const nameSize = depth === 0 ? "text-[14px]" : depth === 1 ? "text-[13px]" : "text-[12.5px]";
    const contentSize = depth === 0 ? "text-[14px]" : depth === 1 ? "text-[13.5px]" : "text-[13px]";

    return (
        <div className={`flex flex-col w-full animate-fade-in group ${showMenu ? "relative z-[100]" : "relative has-[.menu-dropdown]:z-[100]"}`}>
            <div className="flex flex-row items-start gap-2.5 sm:gap-3 w-full">
                <UserAvatar
                    src={comment.authorAvatar}
                    name={comment.author}
                    onClick={handleAuthorClick}
                    className={`${avatarSize} mt-0.5 cursor-pointer hover:opacity-90 transition-opacity`}
                    textClassName={depth === 0 ? "text-xs" : "text-[10px]"}
                />

                <div className="flex flex-col flex-1 gap-1 min-w-0">
                    <div className="flex flex-col">
                        <div className="flex flex-row items-center justify-between gap-2">
                            <div className="flex flex-row items-center gap-2 flex-wrap">
                                <p
                                    onClick={handleAuthorClick}
                                    className={`font-bold ${nameSize} hover:underline cursor-pointer text-text`}
                                >
                                    {comment.author}
                                </p>
                                <span className="text-xs text-text-faint">· {formatTimeAgo(comment.timeAgo, t)}</span>
                                {comment.pinned && (
                                    <span
                                        className="inline-flex items-center justify-center w-5 h-5 text-primary bg-primary/10 rounded-full"
                                        title={t("comment.pinnedBadge")}
                                    >
                                        <FontAwesomeIcon icon={faThumbtack} className="text-[10px]" />
                                    </span>
                                )}
                            </div>

                            {/* Actions */}
                            <div className={`relative shrink-0 ${showMenu ? "z-[100]" : ""}`}>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowMenu((prev) => !prev);
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-full text-text-faint hover:text-text hover:bg-surface-hover transition-colors opacity-70 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                                    title={t("comment.options")}
                                    aria-label={t("comment.options")}
                                >
                                    <FontAwesomeIcon icon={faEllipsis} className="text-xs" />
                                </button>

                                {showMenu && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-40"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowMenu(false);
                                            }}
                                        />
                                        <div className="menu-dropdown absolute right-0 top-full mt-1 w-44 bg-surface border border-border rounded-xl shadow-[0_10px_30px_-5px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.45)] z-50 overflow-hidden animate-dropdown py-1">
                                            <button
                                                type="button"
                                                onClick={() => void handleCopy()}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left cursor-pointer"
                                            >
                                                <FontAwesomeIcon icon={copied ? faCheck : faCopy} className={`w-3.5 ${copied ? "text-success-500" : ""}`} />
                                                <span>{copied ? t("comment.copied") : t("comment.copy")}</span>
                                            </button>

                                            {canEdit && !isPendingComment && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditText(comment.content);
                                                        setIsEditing(true);
                                                        setShowMenu(false);
                                                    }}
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left cursor-pointer"
                                                >
                                                    <FontAwesomeIcon icon={faPen} className="w-3.5" />
                                                    <span>{t("comment.edit")}</span>
                                                </button>
                                            )}

                                            {onTogglePinComment && user?.role === "admin" && !isPendingComment && (
                                                <button
                                                    type="button"
                                                    onClick={handleTogglePin}
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left cursor-pointer"
                                                >
                                                    <FontAwesomeIcon icon={faThumbtack} className="w-3.5" />
                                                    <span>{comment.pinned ? t("comment.unpin") : t("comment.pin")}</span>
                                                </button>
                                            )}

                                            {!isAuthor && !isPendingComment && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowMenu(false);
                                                        if (!isLoggedIn) {
                                                            navigate({ to: "/auth" });
                                                            return;
                                                        }
                                                        setShowReportModal(true);
                                                    }}
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left border-t border-border/40 mt-0.5 pt-2 cursor-pointer"
                                                >
                                                    <FontAwesomeIcon icon={faFlag} className="w-3.5 text-accent-500" />
                                                    <span>{t("comment.report")}</span>
                                                </button>
                                            )}

                                            {canDelete && !isPendingComment && (
                                                <button
                                                    type="button"
                                                    onClick={handleDelete}
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-accent-500 hover:bg-surface-hover transition-colors text-left font-medium border-t border-border/40 mt-0.5 pt-2 cursor-pointer"
                                                >
                                                    <FontAwesomeIcon icon={faTrash} className="w-3.5" />
                                                    <span>{t("comment.delete")}</span>
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {isEditing ? (
                            <div className="flex flex-col gap-2 mt-1.5 p-2.5 bg-surface-hover/50 border border-border/80 rounded-xl animate-fade-in">
                                <textarea
                                    ref={(el) => {
                                        if (el) {
                                            el.style.height = "auto";
                                            el.style.height = `${el.scrollHeight}px`;
                                        }
                                    }}
                                    value={editText}
                                    onChange={(e) => {
                                        setEditText(e.target.value);
                                        e.target.style.height = "auto";
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setIsEditing(false);
                                            return;
                                        }
                                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                            e.preventDefault();
                                            handleSaveEdit();
                                        }
                                    }}
                                    className="w-full bg-transparent text-sm text-text resize-none overflow-hidden focus:outline-none min-h-12"
                                    rows={2}
                                    autoFocus
                                />
                                {editText.trim().length > 0 && editText.trim().length < COMMENT_MIN_LENGTH && (
                                    <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                        <FontAwesomeIcon icon={faTriangleExclamation} />
                                        <span>{t("comment.minLenError", { min: COMMENT_MIN_LENGTH, current: editText.trim().length })}</span>
                                    </p>
                                )}
                                {editText.trim().length > COMMENT_MAX_LENGTH && (
                                    <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                        <FontAwesomeIcon icon={faTriangleExclamation} />
                                        <span>{t("comment.maxLenError", { max: COMMENT_MAX_LENGTH })}</span>
                                    </p>
                                )}
                                <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                        className="px-3 py-1 rounded-full text-xs font-semibold text-text-muted hover:bg-surface transition-colors cursor-pointer"
                                    >
                                        {t("comment.cancel")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSaveEdit}
                                        disabled={editText.trim().length < COMMENT_MIN_LENGTH || editText.trim().length > COMMENT_MAX_LENGTH}
                                        className="px-3 py-1 rounded-full text-xs font-bold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        {t("comment.save")}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className={`${contentSize} ${isTombstone ? "text-text-faint italic" : "text-text"} mt-0.5 leading-snug whitespace-pre-wrap break-words`}>
                                {isTombstone
                                    ? t("comment.deletedTombstone", { defaultValue: DELETED_COMMENT_TOMBSTONE })
                                    : renderCommentContent(comment.content)}
                            </p>
                        )}
                        {comment.image && !isTombstone && (
                            <img
                                src={comment.image}
                                alt={t("comment.attachedImage")}
                                onClick={() => setShowImageLightbox(true)}
                                className="mt-2 max-w-[220px] max-h-56 object-cover rounded-xl border border-border cursor-pointer hover:opacity-95 transition-opacity"
                            />
                        )}
                    </div>

                    {/* Actions */}
                    <div className={`flex flex-row items-center gap-4 mt-1 text-xs font-medium text-text-faint ${isPendingComment ? "opacity-50 pointer-events-none" : ""}`}>
                        <div className="flex flex-row items-center gap-0.5 px-2 py-0.5 rounded-full bg-surface-hover/30 border border-border/30 hover:border-border/60 transition-colors">
                            <button
                                type="button"
                                onClick={() => void toggleVote(1)}
                                className={`p-0.5 rounded-full hover:text-primary transition-colors cursor-pointer ${liked ? "text-primary font-bold scale-110" : ""}`}
                                title={liked ? t("post.upvoted") : t("post.upvote")}
                                aria-label={t("post.upvote")}
                            >
                                <FontAwesomeIcon icon={faCaretUp} className="text-xs sm:text-sm" />
                            </button>

                            <span className={`text-[11px] font-bold px-1 min-w-[1rem] text-center select-none ${
                                liked ? "text-primary" : downvoted ? "text-rose-500" : "text-text-muted"
                            }`}>
                                {likeCount - downvoteCount}
                            </span>

                            <button
                                type="button"
                                onClick={() => void toggleVote(-1)}
                                className={`p-0.5 rounded-full hover:text-rose-500 transition-colors cursor-pointer ${downvoted ? "text-rose-500 font-bold scale-110" : ""}`}
                                title={downvoted ? t("post.downvoted") : t("post.downvote")}
                                aria-label={t("post.downvote")}
                            >
                                <FontAwesomeIcon icon={faCaretDown} className="text-xs sm:text-sm" />
                            </button>
                        </div>

                        {isCommentsAllowed && (
                            <button
                                type="button"
                                onClick={handleReplyClick}
                                className={`flex flex-row items-center gap-1.5 hover:text-primary transition-colors cursor-pointer ${isReplying ? "text-primary font-semibold" : ""}`}
                            >
                                <FontAwesomeIcon icon={faReply} className="text-xs" />
                                <span>{t("comment.replyBtn")}</span>
                            </button>
                        )}
                    </div>

                    {/* Reply Input */}
                    {isReplying && isCommentsAllowed && (
                        <div className="mt-3">
                            <CommentComposer
                                value={replyText}
                                onChange={setReplyText}
                                onSubmit={handleSubmitSubReply}
                                onCancel={() => {
                                    setIsReplying(false);
                                    setReplyText("");
                                    clearCommentDraft(userId, postId, comment.id);
                                    replyImage.clear();
                                }}
                                placeholder={t("comment.placeholderReply", { author: comment.author })}
                                submitLabel={t("comment.replyBtn")}
                                imageAttachment={replyImage}
                                autoFocus
                                isSubmitting={isSubmittingReply}
                                textareaClassName="text-sm"
                                containerClassName="bg-surface hover:bg-surface-hover/30 border border-border/60 rounded-xl p-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 shadow-sm animate-fade-in"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Nested Replies - Supports depth up to 3 (Levels 1, 2, 3) */}
            {depth < 3 && (combinedReplies.length > 0 || shouldFetchReplies || (comment.replyCount !== undefined && comment.replyCount > 0)) && (() => {
                let allReplies = sortComments(combinedReplies, sortBy);

                if (depth === 2) {
                    const flatten = (replies: CommentData[]): CommentData[] => {
                        let res: CommentData[] = [];
                        for (const r of replies) {
                            res.push(r);
                            if (r.replies && r.replies.length > 0) {
                                res = res.concat(flatten(r.replies));
                            }
                        }
                        return res;
                    };
                    allReplies = sortComments(flatten(combinedReplies), sortBy);
                }

                const visibleReplies = showAllReplies ? allReplies : [];
                const remoteList = remoteRepliesData ? extractCommentList(remoteRepliesData) : [];
                const hasMoreReplies =
                    (remoteList.length >= replyLimit) ||
                    (comment.replyCount !== undefined && comment.replyCount > allReplies.length);

                const indentClass = depth === 0
                    ? "ml-3 sm:ml-4 pl-3.5 sm:pl-4.5 border-l-2 border-border/50 hover:border-primary/40 transition-colors"
                    : depth === 1
                    ? "ml-2.5 sm:ml-3.5 pl-3 sm:pl-4 border-l-2 border-border/40 hover:border-primary/40 transition-colors"
                    : "ml-2 sm:ml-3 pl-2.5 sm:pl-3.5 border-l-2 border-border/30 hover:border-primary/40 transition-colors";

                return (
                    <div className={`mt-2.5 flex flex-col gap-2.5 ${indentClass}`}>
                        {visibleReplies.map((subCmt) => (
                            <CommentItem
                                key={subCmt.id}
                                postId={postId}
                                comment={subCmt}
                                depth={depth + 1}
                                isLoggedIn={isLoggedIn}
                                isCommentsAllowed={isCommentsAllowed}
                                sortBy={sortBy}
                                commentPatches={commentPatches}
                                onAddReply={onAddReply}
                                onDeleteComment={onDeleteComment}
                                onEditComment={onEditComment}
                                onTogglePinComment={onTogglePinComment}
                            />
                        ))}

                        <div className="pt-0.5 flex flex-wrap items-center gap-3">
                            {!showAllReplies ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAllReplies(true);
                                        setShouldFetchReplies(true);
                                    }}
                                    className="inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-primary transition-colors py-1 pl-1 cursor-pointer group/expand"
                                >
                                    {isRepliesLoading || isRepliesFetching ? (
                                        <FontAwesomeIcon icon={faSpinner} spin className="text-[10px] text-primary" />
                                    ) : (
                                        <FontAwesomeIcon
                                            icon={faReply}
                                            className="rotate-180 text-[10px] text-text-faint group-hover/expand:text-primary transition-transform"
                                        />
                                    )}
                                    <span>
                                        {comment.replyCount && comment.replyCount > 0
                                            ? t("comment.viewRepliesCount", { count: comment.replyCount })
                                            : t("comment.viewMoreReplies")}
                                    </span>
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setShowAllReplies(false)}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-faint hover:text-text-muted transition-colors py-1 pl-1 cursor-pointer"
                                    >
                                        <FontAwesomeIcon icon={faChevronUp} className="text-[10px]" />
                                        <span>{t("comment.hideReplies")}</span>
                                    </button>

                                    {hasMoreReplies && !(isRepliesLoading || isRepliesFetching) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setReplyLimit((prev) => prev + 5);
                                                setShouldFetchReplies(true);
                                            }}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline py-1 cursor-pointer"
                                        >
                                            <FontAwesomeIcon icon={faReply} className="rotate-180 text-[10px]" />
                                            <span>{t("comment.loadMoreReplies")}</span>
                                        </button>
                                    )}

                                    {(isRepliesLoading || isRepliesFetching) && (
                                        <div className="flex items-center gap-1.5 text-xs text-text-muted">
                                            <FontAwesomeIcon icon={faSpinner} spin className="text-[10px] text-primary" />
                                            <span>{t("comment.loadingMoreReplies")}</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                );
            })()}

            {showImageLightbox && comment.image && (
                <Lightbox
                    images={[comment.image]}
                    initialIndex={0}
                    onClose={() => setShowImageLightbox(false)}
                />
            )}

            {showReportModal && (
                <ReportModal
                    targetType="comment"
                    targetId={comment.id}
                    author={comment.author}
                    onClose={() => setShowReportModal(false)}
                />
            )}
        </div>
    );
};
