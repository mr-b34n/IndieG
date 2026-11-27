import { useEffect, useRef, useState, useMemo } from "react";

import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { CaretUp as faCaretUp, CaretDown as faCaretDown, ArrowBendUpLeft as faReply, Image as faImage, Smiley as faFaceSmile, X as faXmark, Lock as faLock, DotsThree as faEllipsis, Trash as faTrash, Flag as faFlag, Copy as faCopy, Check as faCheck, Pen as faPen, PushPin as faThumbtack, Shield as faShieldHalved, Warning as faTriangleExclamation, CaretUp as faChevronUp, CircleNotch as faSpinner, Chats as faCommentsIcon } from "@phosphor-icons/react";
import { useNavigate, Link } from "@tanstack/react-router";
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
import { ReportModal } from "@/features/report";
import { getCurrentAuthor } from "../helpers/getCurrentAuthor";
import {
    saveCommentDraft,
    loadCommentDraft,
    clearCommentDraft,
} from "../helpers/draftStorage";
import { formatTimeAgo } from "@/shared/utils/formatTimeAgo";
import { uploadImageToR2 } from "@/shared/services/upload-service";
import EmojiBox from "@/shared/components/ui/EmojiBox";
import { useCommentsQuery, useReplyCommentsQuery, useCreateCommentMutation, useUpdateCommentMutation, useDeleteCommentMutation } from "@/shared/api/useQueries";
import { votesApi } from "@/shared/api";
import type { CommentEntity } from "@/shared/api/types";



const MAX_COMMENT_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
const COMMENT_IMAGE_ACCEPT = "image/*";

export interface CommentData {
    id: string | number;
    postId?: string;
    authorId?: string;
    author: string;
    authorUsername?: string;
    authorAvatar: string;
    authorBio?: string;
    authorStatus?: string;
    content: string;
    timeAgo: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
    score?: number;
    upvotes?: number;
    downvotes?: number;
    likes: number;
    depth?: number;
    parentId?: string | null;
    image?: string; // URL ảnh đính kèm (nếu có)
    replies?: CommentData[]; // Danh sách reply con
    replyCount?: number; // Tổng số câu trả lời từ backend
    pinned?: boolean; // Ghim bình luận
    userVote?: number | null;
}

interface CommentSectionProps {
    postId: string;
}

interface CommentItemProps {
    postId: string | number;
    comment: CommentData;
    isLoggedIn: boolean;
    isCommentsAllowed?: boolean;
    sortBy?: "top" | "newest";
    depth?: number;
    onAddReply: (parentId: string | number, text: string, image?: string) => void;
    onDeleteComment?: (commentId: string | number) => void;
    onEditComment?: (commentId: string | number, newContent: string) => void;
    onTogglePinComment?: (commentId: string | number) => void;
}

/**
 * Hook nhỏ gọn xử lý chọn/validate/preview 1 ảnh đính kèm cho ô nhập bình luận.
 * Giới hạn: chỉ ảnh, tối đa MAX_COMMENT_IMAGE_SIZE, không cho phép file khác.
 */
function useCommentImageAttachment() {
    const { t } = useTranslation();
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSelect = (selected: File | null) => {
        if (!selected) return;

        if (!selected.type.startsWith("image/")) {
            setError(t('comment.errorOnlyImage'));
            return;
        }

        if (selected.size > MAX_COMMENT_IMAGE_SIZE) {
            setError(t('comment.errorMaxSize'));
            return;
        }

        if (previewUrl) URL.revokeObjectURL(previewUrl);

        setFile(selected);
        setPreviewUrl(URL.createObjectURL(selected));
        setError(null);
    };

    const clear = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setFile(null);
        setPreviewUrl(null);
        setError(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    const openPicker = () => inputRef.current?.click();

    
    
    const toDataUrl = (): Promise<string | undefined> => {
        return new Promise((resolve) => {
            if (!file) {
                resolve(undefined);
                return;
            }
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => resolve(undefined);
            reader.readAsDataURL(file);
        });
    };

    const uploadForPost = async (targetPostId: string | number): Promise<string | undefined> => {
        if (!file) return undefined;
        try {
            const uploaded = await uploadImageToR2({
                file,
                type: "comment",
                postId: String(targetPostId),
            });
            return uploaded.imageUrl || uploaded.url || (await toDataUrl());
        } catch {
            return toDataUrl();
        }
    };

    return { previewUrl, error, inputRef, handleSelect, clear, openPicker, toDataUrl, uploadForPost };
}

const CommentImageInput = ({ inputRef, onSelect }: { inputRef: React.RefObject<HTMLInputElement | null>; onSelect: (file: File | null) => void }) => (
    <input
        ref={inputRef}
        type="file"
        accept={COMMENT_IMAGE_ACCEPT}
        className="hidden"
        onChange={(e) => {
            onSelect(e.target.files?.[0] ?? null);
            e.target.value = "";
        }}
    />
);

const CommentImagePreview = ({ url, onRemove }: { url: string; onRemove: () => void }) => {
    const { t } = useTranslation();
    return (
        <div className="relative w-20 h-20 group">
            <img src={url} alt={t('comment.attachedImage')} className="w-20 h-20 object-cover rounded-xl border border-border" />
            <button
                type="button"
                onClick={onRemove}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center rounded-full bg-surface border border-border text-text-muted hover:text-accent-500 hover:border-accent-500/50 shadow-sm"
                title={t('comment.removeImage')}
            >
                <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
            </button>
        </div>
    );
};

const renderCommentContent = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(@[a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g);
    if (parts.length === 1) return <span>{text}</span>;
    return (
        <span>
            {parts.map((part, i) => {
                if (part.startsWith("@") && part.length > 1) {
                    return (
                        <Link
                            key={i}
                            to="/profile/$userId"
                            params={{ userId: part }}
                            onClick={(e) => e.stopPropagation()}
                            className="text-primary font-semibold hover:underline cursor-pointer"
                        >
                            {part}
                        </Link>
                    );
                }
                return part;
            })}
        </span>
    );
};

const sortComments = (list: CommentData[], sort: "top" | "newest" = "top"): CommentData[] => {
    return [...list]
        .sort((a, b) => {
            if (a.pinned !== b.pinned) return Number(!!b.pinned) - Number(!!a.pinned);
            if (sort === "top") {
                const diff = (b.likes || 0) - (a.likes || 0);
                if (diff !== 0) return diff;
                const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                if (timeA && timeB) return timeB - timeA;
                return b.id.toString().localeCompare(a.id.toString(), undefined, { numeric: true });
            } else {
                const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                if (timeA && timeB) return timeB - timeA;
                return b.id.toString().localeCompare(a.id.toString(), undefined, { numeric: true });
            }
        })
        .map((item) => {
            if (item.replies && item.replies.length > 0) {
                return { ...item, replies: sortComments(item.replies, sort) };
            }
            return item;
        });
};

const CommentItem = ({
    postId,
    comment,
    isLoggedIn,
    isCommentsAllowed = true,
    sortBy = "top",
    depth = 0,
    onAddReply,
    onDeleteComment,
    onEditComment,
    onTogglePinComment,
}: CommentItemProps) => {
    const [liked, setLiked] = useState(comment.userVote === 1);
    const [downvoted, setDownvoted] = useState(comment.userVote === -1);
    const [likeCount, setLikeCount] = useState(comment.upvotes ?? comment.likes ?? 0);
    const [downvoteCount, setDownvoteCount] = useState(comment.downvotes ?? 0);

    const voteSyncSig = `${comment.userVote}:${comment.upvotes}:${comment.downvotes}:${comment.likes}`;
    const [prevVoteSyncSig, setPrevVoteSyncSig] = useState(voteSyncSig);
    if (voteSyncSig !== prevVoteSyncSig) {
        setPrevVoteSyncSig(voteSyncSig);
        setLiked(comment.userVote === 1);
        setDownvoted(comment.userVote === -1);
        setLikeCount(comment.upvotes ?? comment.likes ?? 0);
        setDownvoteCount(comment.downvotes ?? 0);
    }

    const [isReplying, setIsReplying] = useState(false);
    const [replyText, setReplyText] = useState("");
    const [replyMention, setReplyMention] = useState<ActiveMentionMatch | null>(null);
    const [replyMentionIdx, setReplyMentionIdx] = useState(0);
    const { candidates: replyMentionCandidates, loading: replyMentionLoading } = useMentionCandidates(
        replyMention ? replyMention.query : null
    );
    const [showSubEmoji, setShowSubEmoji] = useState(false);
    const [showAllReplies, setShowAllReplies] = useState(depth > 0);
    const replyTextareaRef = useRef<HTMLTextAreaElement>(null);
    const replyImage = useCommentImageAttachment();
    const navigate = useNavigate();
    const { t } = useTranslation();

    
    const [showMenu, setShowMenu] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(comment.content);
    const [copied, setCopied] = useState(false);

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
        if (!remoteRepliesData) return local;
        const remoteList = extractCommentList(remoteRepliesData).map((r) => mapCommentEntityToCommentData(r, depth));
        const merged = [...local];
        remoteList.forEach((r) => {
            if (!merged.some((m) => String(m.id) === String(r.id))) {
                merged.push(r);
            }
        });
        return merged;
    }, [comment.replies, remoteRepliesData, depth]);

    const user = useAuthStore((state) => state.user);
    const currentAuthor = getCurrentAuthor();
    const isAuthor =
        (user?.id && comment.authorId && String(user.id) === String(comment.authorId)) ||
        (user?.username && comment.authorUsername && user.username.toLowerCase() === comment.authorUsername.toLowerCase()) ||
        comment.author === currentAuthor ||
        comment.author === "You";

    const handleAuthorClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const profileTarget = comment.authorUsername || comment.authorId || comment.author;
        if (profileTarget && profileTarget !== "Thành viên" && profileTarget !== "You") {
            navigate({ to: "/profile/$userId", params: { userId: profileTarget } });
        }
    };

    const requireVerifiedEmail = useAuthStore((state) => state.requireVerifiedEmail);

    const toggleLike = async () => {
        if (!isLoggedIn) {
            navigate({ to: "/auth" });
            return;
        }
        if (!requireVerifiedEmail("upvote bình luận")) return;
        const commentId = comment.id;
        if (liked) {
            setLiked(false);
            setLikeCount((prev) => Math.max(0, prev - 1));
            try {
                await votesApi.deleteVoteComment(commentId);
            } catch {
                setLiked(true);
                setLikeCount((prev) => prev + 1);
            }
        } else {
            const wasDownvoted = downvoted;
            setLiked(true);
            setLikeCount((prev) => prev + 1);
            if (wasDownvoted) {
                setDownvoted(false);
                setDownvoteCount((prev) => Math.max(0, prev - 1));
            }
            try {
                await votesApi.voteComment(commentId, 1);
            } catch {
                setLiked(false);
                setLikeCount((prev) => Math.max(0, prev - 1));
                if (wasDownvoted) {
                    setDownvoted(true);
                    setDownvoteCount((prev) => prev + 1);
                }
            }
        }
    };

    const toggleDownvote = async () => {
        if (!isLoggedIn) {
            navigate({ to: "/auth" });
            return;
        }
        if (!requireVerifiedEmail("downvote bình luận")) return;
        const commentId = comment.id;
        if (downvoted) {
            setDownvoted(false);
            setDownvoteCount((prev) => Math.max(0, prev - 1));
            try {
                await votesApi.deleteVoteComment(commentId);
            } catch {
                setDownvoted(true);
                setDownvoteCount((prev) => prev + 1);
            }
        } else {
            const wasLiked = liked;
            setDownvoted(true);
            setDownvoteCount((prev) => prev + 1);
            if (wasLiked) {
                setLiked(false);
                setLikeCount((prev) => Math.max(0, prev - 1));
            }
            try {
                await votesApi.voteComment(commentId, -1);
            } catch {
                setDownvoted(false);
                setDownvoteCount((prev) => Math.max(0, prev - 1));
                if (wasLiked) {
                    setLiked(true);
                    setLikeCount((prev) => prev + 1);
                }
            }
        }
    };

    const userId = user?.id ? String(user.id) : undefined;
    const replyHandle = comment.authorUsername || comment.author;
    const mentionPrefix = depth >= 1 ? `@${replyHandle}` : "";

    const replyMentionResetKey = `${replyMention?.query ?? ""}:${replyMentionCandidates.length}`;
    const [prevReplyMentionResetKey, setPrevReplyMentionResetKey] = useState(replyMentionResetKey);
    if (replyMentionResetKey !== prevReplyMentionResetKey) {
        setPrevReplyMentionResetKey(replyMentionResetKey);
        setReplyMentionIdx(0);
    }

    const handleSelectReplyMention = (candidate: MentionCandidate) => {
        if (!replyMention) return;
        const { nextText, nextCursorPos } = insertMentionIntoText(
            replyText,
            replyMention.startIndex,
            replyMention.endIndex,
            candidate.username
        );
        setReplyText(nextText);
        setReplyMention(null);
        requestAnimationFrame(() => {
            if (replyTextareaRef.current) {
                replyTextareaRef.current.focus();
                replyTextareaRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
            }
        });
    };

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
        if (!isLoggedIn) {
            navigate({ to: "/auth" });
            return;
        }
        if (!requireVerifiedEmail("trả lời bình luận")) return;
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

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setReplyText(val);
        setReplyMention(getActiveMentionQuery(val, e.target.selectionStart ?? val.length));
        e.target.style.height = "auto";
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    const handleSubmitSubReply = async () => {
        if (!requireVerifiedEmail("gửi bình luận")) return;
        const textLen = replyText.trim().length;
        if (textLen > 0 && textLen < 6) return;
        if (textLen === 0 && !replyImage.previewUrl) return;
        if (textLen > 1000) return;
        const imageUrl = await replyImage.uploadForPost(postId);
        onAddReply(comment.id, replyText.trim(), imageUrl);
        setReplyText("");
        clearCommentDraft(userId, postId, comment.id);
        replyImage.clear();
        setIsReplying(false);
        setShowAllReplies(true);
        if (replyTextareaRef.current) replyTextareaRef.current.style.height = "auto";
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(comment.content);
        setCopied(true);
        setTimeout(() => {
            setCopied(false);
            setShowMenu(false);
        }, 1500);
    };

    const handleSaveEdit = () => {
        if (!requireVerifiedEmail("chỉnh sửa bình luận")) return;
        const editLen = editText.trim().length;
        if (editLen < 6 || editLen > 1000) return;
        if (onEditComment) {
            onEditComment(comment.id, editText.trim());
        }
        setIsEditing(false);
    };

    const handleDelete = () => {
        if (!requireVerifiedEmail("xóa bình luận")) return;
        if (onDeleteComment) {
            onDeleteComment(comment.id);
        }
        setShowMenu(false);
    };

    const handleTogglePin = () => {
        if (!requireVerifiedEmail("ghim bình luận")) return;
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
                                        title={t('comment.pinnedBadge')}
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
                                    className="w-7 h-7 flex items-center justify-center rounded-full text-text-faint hover:text-text hover:bg-surface-hover transition-colors opacity-70 group-hover:opacity-100 focus:opacity-100"
                                    title={t('comment.options')}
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
                                                onClick={handleCopy}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left"
                                            >
                                                <FontAwesomeIcon icon={copied ? faCheck : faCopy} className={`w-3.5 ${copied ? "text-success-500" : ""}`} />
                                                <span>{copied ? t('comment.copied') : t('comment.copy')}</span>
                                            </button>

                                            {isAuthor && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditText(comment.content);
                                                        setIsEditing(true);
                                                        setShowMenu(false);
                                                    }}
                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left"
                                                >
                                                    <FontAwesomeIcon icon={faPen} className="w-3.5" />
                                                    <span>{t('comment.edit')}</span>
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={handleTogglePin}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left"
                                            >
                                                <FontAwesomeIcon icon={faThumbtack} className="w-3.5" />
                                                <span>{comment.pinned ? t('comment.unpin') : t('comment.pin')}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowMenu(false);
                                                    setShowReportModal(true);
                                                }}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-text-muted hover:bg-surface-hover hover:text-text transition-colors text-left border-t border-border/40 mt-0.5 pt-2"
                                            >
                                                <FontAwesomeIcon icon={faFlag} className="w-3.5 text-accent-500" />
                                                <span>{t('comment.report')}</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={handleDelete}
                                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-accent-500 hover:bg-surface-hover transition-colors text-left font-medium border-t border-border/40 mt-0.5 pt-2"
                                            >
                                                <FontAwesomeIcon icon={faTrash} className="w-3.5" />
                                                <span>{t('comment.delete')}</span>
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {isEditing ? (
                            <div className="flex flex-col gap-2 mt-1.5 p-2.5 bg-surface-hover/50 border border-border/80 rounded-xl animate-fade-in">
                                <textarea
                                    value={editText}
                                    onChange={(e) => {
                                        setEditText(e.target.value);
                                        e.target.style.height = "auto";
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    className="w-full bg-transparent text-sm text-text resize-none focus:outline-none min-h-12"
                                    rows={2}
                                    autoFocus
                                />
                                {editText.trim().length > 0 && editText.trim().length < 6 && (
                                    <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                        <FontAwesomeIcon icon={faTriangleExclamation} />
                                        <span>{t('comment.minLenError', { min: 6, current: editText.trim().length })}</span>
                                    </p>
                                )}
                                {editText.trim().length > 1000 && (
                                    <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                        <FontAwesomeIcon icon={faTriangleExclamation} />
                                        <span>{t('comment.maxLenError', { max: 1000 })}</span>
                                    </p>
                                )}
                                <div className="flex justify-end gap-2 pt-1 border-t border-border/40">
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                        className="px-3 py-1 rounded-full text-xs font-semibold text-text-muted hover:bg-surface transition-colors"
                                    >
                                        {t('comment.cancel')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSaveEdit}
                                        disabled={editText.trim().length < 6 || editText.trim().length > 1000}
                                        className="px-3 py-1 rounded-full text-xs font-bold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {t('comment.save')}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className={`${contentSize} text-text mt-0.5 leading-snug whitespace-pre-wrap break-words`}>
                                {renderCommentContent(comment.content)}
                            </p>
                        )}
                        {comment.image && (
                            <img
                                src={comment.image}
                                alt={t('comment.attachedImage')}
                                className="mt-2 max-w-[220px] max-h-56 object-cover rounded-xl border border-border cursor-pointer hover:opacity-95 transition-opacity"
                            />
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-row items-center gap-4 mt-1 text-xs font-medium text-text-faint">
                        <div className="flex flex-row items-center gap-0.5 px-2 py-0.5 rounded-full bg-surface-hover/30 border border-border/30 hover:border-border/60 transition-colors">
                            <button 
                                onClick={toggleLike} 
                                className={`p-0.5 rounded-full hover:text-primary transition-colors ${liked ? "text-primary font-bold scale-110" : ""}`}
                                title={liked ? t('post.upvoted', { defaultValue: "Đã upvote" }) : t('post.upvote', { defaultValue: "Upvote" })}
                            >
                                <FontAwesomeIcon icon={faCaretUp} className="text-xs sm:text-sm" />
                            </button>

                            <span className={`text-[11px] font-bold px-1 min-w-[1rem] text-center select-none ${
                                liked ? "text-primary" : downvoted ? "text-rose-500" : "text-text-muted"
                            }`}>
                                {likeCount - downvoteCount}
                            </span>

                            <button 
                                onClick={toggleDownvote} 
                                className={`p-0.5 rounded-full hover:text-rose-500 transition-colors ${downvoted ? "text-rose-500 font-bold scale-110" : ""}`}
                                title={downvoted ? t('post.downvoted', { defaultValue: "Đã downvote" }) : t('post.downvote', { defaultValue: "Downvote" })}
                            >
                                <FontAwesomeIcon icon={faCaretDown} className="text-xs sm:text-sm" />
                            </button>
                        </div>

                        {isCommentsAllowed && (
                            <button 
                                onClick={handleReplyClick}
                                className={`flex flex-row items-center gap-1.5 hover:text-primary transition-colors ${isReplying ? "text-primary font-semibold" : ""}`}
                            >
                                <FontAwesomeIcon icon={faReply} className="text-xs" />
                                <span>{t('comment.replyBtn')}</span>
                            </button>
                        )}
                    </div>

                    {/* Reply Input */}
                    {isReplying && isCommentsAllowed && (
                        <div className="relative flex flex-col gap-2 mt-3 p-3 bg-surface hover:bg-surface-hover/30 border border-border/60 rounded-xl focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 shadow-sm transition-all duration-200 animate-fade-in">
                            <MentionSuggestionsPopover
                                query={replyMention ? replyMention.query : null}
                                candidates={replyMentionCandidates}
                                loading={replyMentionLoading}
                                activeIndex={replyMentionIdx}
                                onSelect={handleSelectReplyMention}
                                onHoverIndex={setReplyMentionIdx}
                                position="above"
                            />
                            <textarea
                                ref={replyTextareaRef}
                                value={replyText}
                                onChange={handleInput}
                                onKeyUp={(e) => {
                                    const target = e.currentTarget;
                                    setReplyMention(getActiveMentionQuery(target.value, target.selectionStart ?? target.value.length));
                                }}
                                onBlur={() => {
                                    window.setTimeout(() => setReplyMention(null), 150);
                                }}
                                onKeyDown={(e) => {
                                    if (replyMention && replyMentionCandidates.length > 0) {
                                        if (e.key === "ArrowDown") {
                                            e.preventDefault();
                                            setReplyMentionIdx((prev) => (prev + 1) % replyMentionCandidates.length);
                                            return;
                                        }
                                        if (e.key === "ArrowUp") {
                                            e.preventDefault();
                                            setReplyMentionIdx((prev) => (prev - 1 + replyMentionCandidates.length) % replyMentionCandidates.length);
                                            return;
                                        }
                                        if (e.key === "Enter" || e.key === "Tab") {
                                            e.preventDefault();
                                            const chosen = replyMentionCandidates[replyMentionIdx] || replyMentionCandidates[0];
                                            if (chosen) handleSelectReplyMention(chosen);
                                            return;
                                        }
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            setReplyMention(null);
                                            return;
                                        }
                                    }
                                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                                        e.preventDefault();
                                        const textLen = replyText.trim().length;
                                        const valid = (textLen >= 6 || (!textLen && replyImage.previewUrl)) && textLen <= 1000;
                                        if (valid) {
                                            handleSubmitSubReply();
                                        }
                                    }
                                }}
                                placeholder={t('comment.placeholderReply', { author: comment.author })}
                                className="w-full bg-transparent text-sm text-text placeholder:text-text-faint resize-none overflow-hidden focus:outline-none min-h-[24px]"
                                rows={1}
                                autoFocus
                            />

                            <CommentImageInput inputRef={replyImage.inputRef} onSelect={replyImage.handleSelect} />

                            {replyImage.previewUrl && (
                                <CommentImagePreview url={replyImage.previewUrl} onRemove={replyImage.clear} />
                            )}
                            {replyImage.error && (
                                <p className="text-xs text-accent-500 font-medium">{replyImage.error}</p>
                            )}

                            {replyText.trim().length > 0 && replyText.trim().length < 6 && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t('comment.minLenError', { min: 6, current: replyText.trim().length })}</span>
                                </p>
                            )}
                            {replyText.trim().length > 1000 && (
                                <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 my-1">
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    <span>{t('comment.maxLenError', { max: 1000 })}</span>
                                </p>
                            )}

                            <div className="flex flex-row items-center justify-between gap-2 pt-2 border-t border-border/60">
                                <div className="flex flex-row items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={replyImage.openPicker}
                                        className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:bg-surface-hover hover:text-primary transition-colors"
                                        title={t('comment.attachImage')}
                                    >
                                        <FontAwesomeIcon icon={faImage} className="text-sm" />
                                    </button>

                                    <div className="relative">
                                        <button 
                                            type="button"
                                            onClick={() => setShowSubEmoji((prev) => !prev)}
                                            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:bg-surface-hover hover:text-primary transition-colors" 
                                            title="Add emoji"
                                        >
                                            <FontAwesomeIcon icon={faFaceSmile} className="text-sm" />
                                        </button>
                                        <EmojiBox
                                            isOpen={showSubEmoji}
                                            onClose={() => setShowSubEmoji(false)}
                                            onSelect={(_id, char) => {
                                                setReplyText((prev) => prev + char);
                                                setShowSubEmoji(false);
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-row gap-2">
                                    <button
                                        onClick={() => {
                                            setIsReplying(false);
                                            replyImage.clear();
                                        }}
                                        className="px-3 py-1 rounded-full text-xs font-semibold text-text-muted hover:bg-surface-hover transition-colors"
                                    >
                                        {t('comment.cancel')}
                                    </button>
                                    <button
                                        onClick={handleSubmitSubReply}
                                        disabled={
                                            (replyText.trim().length > 0 && replyText.trim().length < 6) ||
                                            replyText.trim().length > 1000 ||
                                            (!replyText.trim() && !replyImage.previewUrl)
                                        }
                                        className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                                            (replyText.trim().length >= 6 || (!replyText.trim() && replyImage.previewUrl)) &&
                                            replyText.trim().length <= 1000
                                                ? "bg-primary text-white hover:bg-primary-hover cursor-pointer"
                                                : "bg-surface-hover text-text-faint cursor-not-allowed"
                                        }`}
                                    >
                                        {t('comment.replyBtn')}
                                    </button>
                                </div>
                            </div>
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
                
                // Align replies with subtle vertical thread guide lines. Max 3 visual depths: 0, 1, 2 (Levels 1, 2, 3).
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
                                            ? (t('comment.viewReplies', { count: comment.replyCount }) || `Xem ${comment.replyCount} câu trả lời`)
                                            : (t('comment.viewMoreReplies') || "Xem câu trả lời")}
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
                                        <span>{t('comment.hideReplies')}</span>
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
                                            <span>{t('comment.loadMoreReplies')}</span>
                                        </button>
                                    )}

                                    {(isRepliesLoading || isRepliesFetching) && (
                                        <div className="flex items-center gap-1.5 text-xs text-text-muted">
                                            <FontAwesomeIcon icon={faSpinner} spin className="text-[10px] text-primary" />
                                            <span>{t('comment.loadingMoreReplies')}</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                );
            })()}

            {showReportModal && (
                <ReportModal
                    postId={`comment-${comment.id}`}
                    author={comment.author}
                    onClose={() => setShowReportModal(false)}
                />
            )}
        </div>
    );
};

function extractCommentList(res: unknown): CommentEntity[] {
    if (!res) return [];
    if (Array.isArray(res)) return res as CommentEntity[];
    if (typeof res === "object") {
        const obj = res as Record<string, unknown>;
        if (Array.isArray(obj.items)) return obj.items as CommentEntity[];
        if (Array.isArray(obj.data)) return obj.data as CommentEntity[];
        if (Array.isArray(obj.comments)) return obj.comments as CommentEntity[];
    }
    return [];
}

function mapCommentEntityToCommentData(c: CommentEntity, parentDepth?: number): CommentData {
    const currentDepth = c.depth !== undefined ? c.depth : (parentDepth !== undefined ? parentDepth + 1 : 0);
    const authorObj = (typeof c.author === "object" && c.author !== null
        ? c.author
        : ((c as { user?: unknown }).user && typeof (c as { user?: unknown }).user === "object"
            ? (c as { user?: unknown }).user
            : null)) as {
        id?: string;
        name?: string;
        username?: string;
        displayName?: string;
        avatar?: string;
        avatarUrl?: string;
        avatar_url?: string;
        bio?: string;
        status?: string;
    } | null;

    const authorName = authorObj
        ? (authorObj.name || (authorObj as { displayName?: string }).displayName || authorObj.username || "Thành viên")
        : (typeof c.author === "string" && c.author.trim() ? c.author : ((c as { authorName?: string }).authorName || (c.authorId ? `User_${c.authorId.slice(-4)}` : "Thành viên")));

    const authorAvatar = authorObj
        ? (authorObj.avatarUrl || authorObj.avatar || (authorObj as { avatar_url?: string }).avatar_url || "")
        : ((c as { authorAvatar?: string }).authorAvatar || "");

    // Children can be an array of CommentEntity objects or an array of ID strings
    const isChildObject = (item: unknown): item is CommentEntity =>
        typeof item === "object" && item !== null && "id" in item && "content" in item;

    const childList = Array.isArray(c.children)
        ? (c.children.filter(isChildObject) as CommentEntity[])
        : ((c as { replies?: CommentEntity[] }).replies || []);

    const mappedReplies = childList.map((ch) => mapCommentEntityToCommentData(ch, currentDepth));

    let parsedReplyCount = 0;
    if (Array.isArray(c.replyCount)) {
        parsedReplyCount = c.replyCount.length;
    } else if (typeof c.replyCount === "number") {
        parsedReplyCount = c.replyCount;
    } else if (typeof c.replyCount === "string") {
        parsedReplyCount = parseInt(c.replyCount, 10) || 0;
    } else if (Array.isArray(c.children)) {
        parsedReplyCount = c.children.length;
    } else if (typeof (c as { repliesCount?: number }).repliesCount === "number") {
        parsedReplyCount = (c as { repliesCount?: number }).repliesCount!;
    } else if (mappedReplies.length > 0) {
        parsedReplyCount = mappedReplies.length;
    }

    const calculatedScore =
        c.score !== undefined
            ? c.score
            : c.upvotes !== undefined
            ? c.upvotes - (c.downvotes || 0)
            : (c.likesCount ?? c.likes ?? 0);

    return {
        id: c.id,
        postId: c.postId,
        authorId: c.authorId || authorObj?.id,
        author: authorName,
        authorUsername: authorObj?.username,
        authorAvatar: authorAvatar,
        authorBio: authorObj?.bio,
        authorStatus: authorObj?.status,
        parentId: c.parentId ?? (typeof c.parent === "string" ? c.parent : (c.parent?.id ?? null)),
        depth: currentDepth,
        content: c.content || "",
        timeAgo: c.createdAt ? formatTimeAgo(c.createdAt) : "Vừa xong",
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        deletedAt: c.deletedAt,
        score: calculatedScore,
        upvotes: c.upvotes ?? c.likesCount ?? c.likes ?? 0,
        downvotes: c.downvotes ?? 0,
        likes: calculatedScore,
        pinned: !!c.pinned,
        image: c.imageUrl || c.image || undefined,
        replies: mappedReplies.length > 0 ? mappedReplies : undefined,
        replyCount: parsedReplyCount,
        userVote: c.userVote ?? null,
    };
}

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