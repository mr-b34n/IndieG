import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { X as faXmark, Chat as faComment, PushPin as faThumbtack, Warning as faTriangleExclamation, EyeSlash as faEyeSlash } from "@phosphor-icons/react";
import type { PostData, PostFileAttachment } from "../types";
import { postToEditableAttachments, prepareAttachmentsForSave, revokeAttachmentUrls, type EditableAttachment } from "../helpers/postAttachments";
import { AttachmentPicker } from "./AttachmentPicker";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useHotkeys } from "@/shared/hooks/useHotkeys";
import { useRegisterOverlay } from "@/shared/utils/overlayManager";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { toast } from "@/shared/store/useToastStore";
import { RichTextEditor } from "@/shared/components/ui/RichTextEditor";

export interface EditPostModalProps {
    initialTitle: string;
    initialContent: string;
    initialAttachments?: Partial<Pick<PostData, "images" | "files">> | PostData;
    initialPrivacy?: "public" | "friends" | "private";
    initialAllowComments?: boolean;
    initialPinned?: boolean;
    initialSpoiler?: boolean;
    initialNsfw?: boolean;
    onClose: () => void;
    onSave: (data: {
        title: string;
        content: string;
        images?: string[];
        files?: PostFileAttachment[];
        privacy?: "public" | "friends" | "private";
        allowComments?: boolean;
        pinned?: boolean;
        isSpoiler?: boolean;
        isNsfw?: boolean;
    }) => void | boolean | Promise<void | boolean>;
}

export const EditPostModal = ({
    initialTitle,
    initialContent,
    initialAttachments,
    initialPrivacy,
    initialAllowComments,
    initialPinned,
    initialSpoiler,
    initialNsfw,
    onClose,
    onSave,
}: EditPostModalProps) => {
    const { t } = useTranslation();
    const isAdmin = useAuthStore((state) => state.user?.role === "admin");
    const [title, setTitle] = useState(initialTitle);
    const [content, setContent] = useState(initialContent);
    const [attachments, setAttachments] = useState<EditableAttachment[]>(() =>
        initialAttachments ? postToEditableAttachments(initialAttachments) : []
    );
    const [privacy] = useState<"public" | "friends" | "private">(initialPrivacy ?? "public");
    const [allowComments, setAllowComments] = useState<boolean>(initialAllowComments ?? true);
    const [pinned, setPinned] = useState<boolean>(initialPinned ?? false);
    const [isSpoiler, setIsSpoiler] = useState<boolean>(initialSpoiler ?? false);
    const [isNsfw, setIsNsfw] = useState<boolean>(initialNsfw ?? false);
    const [isSaving, setIsSaving] = useState(false);
    const isSavingRef = useRef(false);

    const titleLen = title.trim().length;
    const contentLen = content.trim().length;
    const isTitleValid = titleLen === 0 || (titleLen >= 6 && titleLen <= 200);
    const isContentValid = (contentLen >= 6 || (contentLen === 0 && attachments.length > 0)) && contentLen <= 10000;
    const canSave = isTitleValid && isContentValid && (titleLen > 0 || contentLen > 0 || attachments.length > 0) && !isSaving;

    const handleSave = async () => {
        if (!canSave || isSavingRef.current) return;

        isSavingRef.current = true;
        setIsSaving(true);
        try {
            const { images, files } = await prepareAttachmentsForSave(attachments);
            const result = await onSave({
                title: title.trim(),
                content: content.trim(),
                images,
                files,
                privacy,
                allowComments,
                pinned,
                isSpoiler,
                isNsfw,
            });
            if (result !== false) {
                revokeAttachmentUrls(attachments);
                onClose();
            }
        } catch {
            toast.error(t("post.imageUploadFailed"));
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    };

    const handleClose = () => {
        revokeAttachmentUrls(attachments);
        onClose();
    };

    useRegisterOverlay({
        id: "edit-post-modal",
        isOpen: true,
        onClose: handleClose,
        priority: 100,
    });

    useHotkeys(
        ["Mod", "Enter"],
        () => {
            if (canSave) {
                void handleSave();
            }
        },
        { ignoreInput: false }
    );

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
                    handleClose();
                }}
            />

            <div className="relative w-full max-w-lg max-h-[90vh] bg-surface border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up">
                <div className="flex flex-row items-center justify-between px-5 py-4 border-b border-border bg-surface-hover/30 shrink-0">
                    <h3 className="font-bold text-lg text-text">{t('post.edit')}</h3>
                    <button
                        onClick={handleClose}
                        aria-label={t('common.close')}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text transition-colors"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                <div className="flex flex-col p-5 gap-4 overflow-y-auto scrollbar-none">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="edit-post-title" className="text-sm font-semibold text-text">
                            {t('feed.postTitle')}
                        </label>
                        <input
                            id="edit-post-title"
                            type="text"
                            value={title}
                            maxLength={200}
                            spellCheck={false}
                            autoCorrect="off"
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={t('feed.postTitle')}
                            className="w-full h-10 px-4 bg-surface-hover border border-border rounded-xl text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                        />
                        {title.trim().length > 0 && title.trim().length < 6 && (
                            <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <span>{t('feed.titleMinLenError', { min: 6, current: title.trim().length })}</span>
                            </p>
                        )}
                        {title.trim().length > 200 && (
                            <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <span>{t('feed.titleMaxLenError', { max: 200 })}</span>
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-2">
                        <label htmlFor="edit-post-content" className="text-sm font-semibold text-text">
                            {t('feed.whatOnMind')}
                        </label>
                        <RichTextEditor
                            value={content}
                            onChange={setContent}
                            placeholder={t('feed.whatOnMind')}
                            minHeight="140px"
                        />
                        {content.trim().length > 0 && content.trim().length < 6 && attachments.length === 0 && (
                            <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <span>{t('feed.contentMinLenError', { min: 6, current: content.trim().length })}</span>
                            </p>
                        )}
                        {content.trim().length > 10000 && (
                            <p className="text-xs text-amber-500 font-medium flex items-center gap-1.5 mt-0.5">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <span>{t('feed.contentMaxLenError', { max: 10000 })}</span>
                            </p>
                        )}
                    </div>

                    <AttachmentPicker
                        attachments={attachments}
                        onChange={setAttachments}
                        allowFiles={false}
                    />

                    <div className="flex flex-col gap-2.5 pt-2 border-t border-border/80">
                        <label className="text-sm font-semibold text-text">{t('post.postSettings')}</label>

                        <div className="flex flex-col gap-3 bg-surface-hover/40 p-3.5 rounded-xl border border-border/60">
                            {/* 1. Cho phép bình luận */}
                            <div className="flex items-center justify-between py-0.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-text">
                                    <FontAwesomeIcon icon={faComment} className="w-3.5 text-text-muted" />
                                    <span>{t('feed.allowComments')}</span>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={allowComments}
                                    onClick={() => setAllowComments(!allowComments)}
                                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                        allowComments ? "bg-primary" : "bg-border text-text-faint"
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                            allowComments ? "translate-x-4" : "translate-x-1"
                                        }`}
                                    />
                                </button>
                            </div>

                            {/* 2. Cảnh báo Spoiler */}
                            <div className="flex items-center justify-between py-0.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-text">
                                    <FontAwesomeIcon icon={faEyeSlash} className="w-3.5 text-amber-400" />
                                    <span>{t('feed.warningSpoiler')}</span>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isSpoiler}
                                    onClick={() => setIsSpoiler(!isSpoiler)}
                                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                        isSpoiler ? "bg-amber-500" : "bg-border text-text-faint"
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                            isSpoiler ? "translate-x-4" : "translate-x-1"
                                        }`}
                                    />
                                </button>
                            </div>

                            {/* 3. Cảnh báo 18+ (NSFW) */}
                            <div className="flex items-center justify-between py-0.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-text">
                                    <FontAwesomeIcon icon={faTriangleExclamation} className="w-3.5 text-rose-400" />
                                    <span>{t('feed.warningNsfw')}</span>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isNsfw}
                                    onClick={() => setIsNsfw(!isNsfw)}
                                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                        isNsfw ? "bg-rose-500" : "bg-border text-text-faint"
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                            isNsfw ? "translate-x-4" : "translate-x-1"
                                        }`}
                                    />
                                </button>
                            </div>

                            {/* 4. Ghim bài viết (chỉ admin) */}
                            {isAdmin && (
                                <div className="flex items-center justify-between py-0.5">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-text">
                                        <FontAwesomeIcon icon={faThumbtack} className="w-3.5 text-text-muted" />
                                        <span>{t('feed.pinned')}</span>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={pinned}
                                        onClick={() => setPinned(!pinned)}
                                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                            pinned ? "bg-primary" : "bg-border text-text-faint"
                                        }`}
                                    >
                                        <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                                pinned ? "translate-x-4" : "translate-x-1"
                                            }`}
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-row gap-3 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSaving}
                            className="flex-1 py-2.5 rounded-full font-semibold text-sm text-text bg-surface-hover hover:bg-border transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleSave()}
                            disabled={!canSave}
                            className={`flex-1 py-2.5 rounded-full font-semibold text-sm transition-colors cursor-pointer ${
                                canSave
                                    ? "bg-primary text-white hover:bg-primary-hover shadow-sm"
                                    : "bg-surface-hover text-text-faint cursor-not-allowed"
                            }`}
                        >
                            {isSaving ? t('common.loading') : t('post.saveEdit')}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
