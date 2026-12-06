import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { isApiEnabled } from "@/shared/api/client";
import { uploadImageToR2 } from "@/shared/services/upload-service";

const MAX_COMMENT_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB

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

    const clear = () => {
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        setFile(null);
        setPreviewUrl(null);
        setError(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    const handleSelect = (selected: File | null) => {
        if (!selected) return;

        if (!selected.type.startsWith("image/")) {
            clear();
            setError(t("comment.errorOnlyImage"));
            return;
        }

        if (selected.size > MAX_COMMENT_IMAGE_SIZE) {
            clear();
            setError(t("comment.errorMaxSize"));
            return;
        }

        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);

        setFile(selected);
        setPreviewUrl(URL.createObjectURL(selected));
        setError(null);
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
        if (!isApiEnabled()) {
            return toDataUrl();
        }
        const uploaded = await uploadImageToR2({
            file,
            type: "comment",
            postId: String(targetPostId),
        });
        const url = uploaded.imageUrl || uploaded.url;
        if (!url || !/^https?:\/\//i.test(url)) {
            throw new Error(t("post.imageUploadFailed"));
        }
        return url;
    };

    return { previewUrl, error, inputRef, handleSelect, clear, openPicker, toDataUrl, uploadForPost };
}
