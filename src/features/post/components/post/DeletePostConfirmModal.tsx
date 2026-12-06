import { createPortal } from "react-dom";
import { useRegisterOverlay } from "@/shared/utils/overlayManager";

export interface DeletePostConfirmModalProps {
    title: string;
    description: string;
    cancelLabel: string;
    confirmLabel: string;
    onCancel: () => void;
    onConfirm: () => void;
}

export const DeletePostConfirmModal = ({
    title,
    description,
    cancelLabel,
    confirmLabel,
    onCancel,
    onConfirm,
}: DeletePostConfirmModalProps) => {
    useRegisterOverlay({
        id: "delete-post-confirm-modal",
        isOpen: true,
        onClose: onCancel,
        priority: 110,
    });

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
                    onCancel();
                }}
            />
            <div className="relative w-full max-w-sm bg-surface border border-border rounded-2xl shadow-2xl p-5 flex flex-col gap-4 animate-slide-up">
                <div className="flex flex-col gap-1.5">
                    <h3 className="font-bold text-base text-text">{title}</h3>
                    <p className="text-sm text-text-muted leading-relaxed">{description}</p>
                </div>
                <div className="flex flex-row gap-2.5 justify-end pt-1">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 rounded-full text-xs font-semibold text-text bg-surface-hover hover:bg-border transition-colors cursor-pointer"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="px-4 py-2 rounded-full text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 transition-colors cursor-pointer shadow-sm"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};
