import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AppIcon as FontAwesomeIcon, type AppIconComponent as IconDefinition } from "@/shared/components/ui/Icon";
import { X } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";

export type ModalVariant = "default" | "security" | "admin" | "danger";

export interface AppModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string | React.ReactNode;
    icon?: IconDefinition | React.ReactNode;
    variant?: ModalVariant;
    maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
    children: React.ReactNode;
    footer?: React.ReactNode;
}

const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
};

export const AppModal: React.FC<AppModalProps> = ({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    variant = "default",
    maxWidth = "md",
    children,
    footer,
}) => {
    const { t } = useTranslation();
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    // Save previous focus on open and restore on close
    useEffect(() => {
        if (isOpen) {
            previousFocusRef.current = document.activeElement as HTMLElement | null;

            // Focus the modal or first focusable element
            const timer = setTimeout(() => {
                if (modalRef.current) {
                    const focusable = modalRef.current.querySelectorAll<HTMLElement>(
                        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                    );
                    if (focusable.length > 0) {
                        focusable[0].focus();
                    } else {
                        modalRef.current.focus();
                    }
                }
            }, 50);

            return () => {
                clearTimeout(timer);
                if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
                    previousFocusRef.current.focus();
                }
            };
        }
    }, [isOpen]);

    // Handle Escape key and focus trap
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose();
                return;
            }

            if (e.key === "Tab" && modalRef.current) {
                const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );
                if (focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Icon surface styles per variant
    let iconBg: string;

    switch (variant) {
        case "security":
            iconBg = "bg-[rgba(255,165,0,0.10)] text-[#FFB020]";
            break;
        case "admin":
            iconBg = "bg-[rgba(255,45,99,0.10)] text-[#FF2D63]";
            break;
        case "danger":
            iconBg = "bg-[rgba(239,68,68,0.10)] text-[#EF4444]";
            break;
        default:
            iconBg = "bg-surface-inner text-text";
            break;
    }

    const modalContent = (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-fade-in font-sans"
            onClick={onClose}
            aria-hidden={!isOpen}
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="app-modal-title"
                tabIndex={-1}
                className={`relative w-full ${maxWidthClasses[maxWidth]} bg-surface rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-text animate-modal outline-none`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Standardized Header (No top accent line or harsh borders) */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 bg-surface shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        {icon && (
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-lg ${iconBg}`}>
                                {"iconName" in (icon as object) ? (
                                    <FontAwesomeIcon icon={icon as IconDefinition} />
                                ) : (
                                    icon as React.ReactNode
                                )}
                            </div>
                        )}
                        <div className="min-w-0">
                            <h3 id="app-modal-title" className="text-base font-black text-text tracking-tight truncate leading-tight">
                                {title}
                            </h3>
                            {subtitle && (
                                <p className="text-xs text-text-muted truncate font-medium mt-0.5">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("common.closeDialog")}
                        className="w-8 h-8 rounded-full bg-surface-inner text-text-muted hover:text-text hover:bg-surface-hover flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-3"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content Area */}
                <div className="px-6 pb-6 pt-2 overflow-y-auto custom-scrollbar space-y-4">
                    {children}
                </div>

                {/* Optional Footer */}
                {footer && (
                    <div className="px-6 py-4 bg-surface-inner shrink-0 flex items-center justify-end gap-3">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );

    return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
};
