import React from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { X as faXmark } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";

const COMMENT_IMAGE_ACCEPT = "image/*";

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
