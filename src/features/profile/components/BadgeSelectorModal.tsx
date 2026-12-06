import { AppIcon } from "@/shared/components/ui/Icon";
import { AppModal } from "@/shared/components/ui/AppModal";
import { Medal, CheckCircle } from "@phosphor-icons/react";
import type { Badge } from "../types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

interface BadgeSelectorModalProps {
    badges: Badge[];
    selectedBadgeId: string;
    onSelect: (id: string) => void;
    onClose: () => void;
    t: TranslateFn;
}

export const BadgeSelectorModal = ({
    badges,
    selectedBadgeId,
    onSelect,
    onClose,
    t,
}: BadgeSelectorModalProps) => (
    <AppModal
        isOpen
        onClose={onClose}
        title={t("profile.equippedBadgeTitle")}
        subtitle={t("profile.selectBadgeDesc")}
        icon={<AppIcon icon={Medal} className="text-gold-400 text-lg" />}
        maxWidth="2xl"
        footer={
            <div className="w-full flex items-center justify-between gap-3">
                <span className="text-xs text-text-faint">{t("profile.allBadgesUnlocked")}</span>
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover text-text font-semibold text-xs transition-colors cursor-pointer"
                >
                    {t("profile.close")}
                </button>
            </div>
        }
    >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto p-0.5">
            {badges.map((b) => {
                const isSelected = b.id === selectedBadgeId;
                return (
                    <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelect(b.id)}
                        className={`p-4 rounded-xl transition-all cursor-pointer flex items-start gap-3.5 relative text-left ${
                            isSelected
                                ? "bg-primary text-white shadow-md"
                                : "bg-surface-inner hover:bg-surface-hover text-text-muted"
                        }`}
                    >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 ${b.color}`}>
                            <AppIcon icon={b.icon} />
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0 pr-6">
                            <span className={`text-[11px] font-bold ${isSelected ? "text-white/90" : "text-primary"}`}>
                                {b.badgeText}
                            </span>
                            <h5 className={`font-bold text-sm ${isSelected ? "text-white" : "text-text"}`}>
                                {b.title}
                            </h5>
                            <p className={`text-xs leading-relaxed line-clamp-2 ${isSelected ? "text-white/80" : "text-text-muted"}`}>
                                {b.desc}
                            </p>
                        </div>
                        {isSelected && (
                            <span
                                className="absolute top-3 right-3 text-white text-base"
                                title={t("profile.equippedBadgeStatus")}
                            >
                                <AppIcon icon={CheckCircle} />
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    </AppModal>
);
