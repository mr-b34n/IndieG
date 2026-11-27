import { useEffect, useRef, useState } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { X as faXmark } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { uploadImageToR2 } from "@/shared/services/upload-service";

const MAX_COMMENT_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB
const COMMENT_IMAGE_ACCEPT = "image/*";

/**
 * Hook nhỏ gọn xử lý chọn/validate/preview 1 ảnh đính kèm cho ô nhập bình luận.
 * Giới hạn: chỉ ảnh, tối đa MAX_COMMENT_IMAGE_SIZE, không cho phép file khác.
 */
export function useCommentImageAttachment() {
    const { t } = useTranslation();
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const previewUrlRef = useRef<string | null>(null);

    useEffect(() => {
        previewUrlRef.current = previewUrl;
    }, [previewUrl]);

    useEffect(() => {
        return () => {
            if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        };
    }, []);

    const handleSelect = (selected: File | null) => {
        if (!selected) return;

        if (!selected.type.startsWith("image/")) {
            setError(t("comment.errorOnlyImage"));
            return;
        }

        if (selected.size > MAX_COMMENT_IMAGE_SIZE) {
            setError(t("comment.errorMaxSize"));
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

export const CommentImageInput = ({
    inputRef,
    onSelect,
}: {
    inputRef: React.RefObject<HTMLInputElement | null>;
    onSelect: (file: File | null) => void;
}) => (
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

export const CommentImagePreview = ({ url, onRemove }: { url: string; onRemove: () => void }) => {
    const { t } = useTranslation();
    return (
        <div className="relative w-20 h-20 group">
            <img src={url} alt={t("comment.attachedImage")} className="w-20 h-20 object-cover rounded-xl border border-border" />
            <button
                type="button"
                onClick={onRemove}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center rounded-full bg-surface border border-border text-text-muted hover:text-accent-500 hover:border-accent-500/50 shadow-sm"
                title={t("comment.removeImage")}
            >
                <FontAwesomeIcon icon={faXmark} className="text-[10px]" />
            </button>
        </div>
    );
};
