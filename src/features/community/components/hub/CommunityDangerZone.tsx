import { useEffect } from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import {
    Warning as faTriangleExclamation,
    Trash as faTrashCan,
    Crown as faCrown,
    X as faXmark,
} from "@phosphor-icons/react";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

export interface TransferCandidate {
    id: string;
    label: string;
    handle?: string;
    role: string;
}

interface CommunityDangerZoneProps {
    communityName: string;
    membersCount: number;
    t: TranslateFn;
    transferCandidates: TransferCandidate[];
    isTransferModalOpen: boolean;
    transferTargetId: string;
    isTransferring: boolean;
    onOpenTransferModal: () => void;
    onCloseTransferModal: () => void;
    onTransferTargetChange: (id: string) => void;
    onConfirmTransfer: () => void;
    isDeleteModalOpen: boolean;
    deleteConfirmName: string;
    isDeleting: boolean;
    onOpenDeleteModal: () => void;
    onCloseDeleteModal: () => void;
    onDeleteConfirmNameChange: (name: string) => void;
    onConfirmDelete: () => void;
}

export function CommunityDangerZone({
    communityName,
    membersCount,
    t,
    transferCandidates,
    isTransferModalOpen,
    transferTargetId,
    isTransferring,
    onOpenTransferModal,
    onCloseTransferModal,
    onTransferTargetChange,
    onConfirmTransfer,
    isDeleteModalOpen,
    deleteConfirmName,
    isDeleting,
    onOpenDeleteModal,
    onCloseDeleteModal,
    onDeleteConfirmNameChange,
    onConfirmDelete,
}: CommunityDangerZoneProps) {
    const isDeleteNameMatched =
        deleteConfirmName.trim().toLowerCase() === communityName.trim().toLowerCase();

    useEffect(() => {
        if (!isTransferModalOpen && !isDeleteModalOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (isTransferModalOpen && !isTransferring) {
                onCloseTransferModal();
            } else if (isDeleteModalOpen && !isDeleting) {
                onCloseDeleteModal();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isTransferModalOpen, isDeleteModalOpen, isTransferring, isDeleting, onCloseTransferModal, onCloseDeleteModal]);

    return (
        <>
            <div className="p-4 rounded-[6px] bg-rose-950/20 border border-rose-500/30 flex flex-col gap-4 mt-2">
                <div className="flex items-center gap-2 text-rose-400">
                    <FontAwesomeIcon icon={faTriangleExclamation} className="text-sm" />
                    <span className="text-xs font-mono font-bold uppercase tracking-wider">{t("hub.dangerZoneTitle")}</span>
                </div>

                <div className="divide-y divide-rose-500/20">
                    <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col max-w-xl">
                            <span className="text-xs font-bold text-text">{t("hub.communitymanagesettings_239")}</span>
                            <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                                {t("hub.communitymanagesettings_240")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onOpenTransferModal}
                            className="px-3 py-1.5 rounded-[4px] bg-surface hover:bg-amber-500/15 border border-amber-500/40 text-xs font-bold text-amber-400 transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                        >
                            {t("hub.communitymanagesettings_241")}
                        </button>
                    </div>

                    <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col max-w-xl">
                            <span className="text-xs font-bold text-rose-400">{t("hub.communitymanagesettings_242")}</span>
                            <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                                {t("hub.communitymanagesettings_243")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onOpenDeleteModal}
                            className="px-3 py-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white transition-colors cursor-pointer shrink-0 self-start sm:self-center shadow-sm"
                        >
                            <FontAwesomeIcon icon={faTrashCan} className="text-xs mr-1.5" />
                            <span>{t("hub.communitymanagesettings_244")}</span>
                        </button>
                    </div>
                </div>
            </div>

            {isTransferModalOpen && (
                <div
                    onClick={() => {
                        if (!isTransferring) onCloseTransferModal();
                    }}
                    className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md bg-surface border border-amber-500/40 rounded-[8px] p-5 shadow-2xl flex flex-col gap-4"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-amber-400">
                                <FontAwesomeIcon icon={faCrown} />
                                <span className="text-xs font-mono font-bold uppercase tracking-wider">
                                    {t("hub.communitymanagesettings_245")}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseTransferModal}
                                className="text-text-muted hover:text-text cursor-pointer"
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        </div>

                        <p className="text-xs text-text-muted leading-relaxed">{t("hub.communitymanagesettings_246")}</p>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-text">{t("hub.communitymanagesettings_247")}</label>
                            <select
                                value={transferTargetId}
                                onChange={(e) => onTransferTargetChange(e.target.value)}
                                className="h-8 px-2.5 rounded-[4px] bg-surface-inner border border-divider-primary text-xs text-text focus:outline-none"
                            >
                                <option value="">
                                    {transferCandidates.length === 0
                                        ? t("hub.noTransferCandidates")
                                        : t("hub.selectMemberOption")}
                                </option>
                                {transferCandidates.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.label} {c.handle ? `(${c.handle})` : ""} — {c.role}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider-primary/40">
                            <button
                                type="button"
                                onClick={onCloseTransferModal}
                                className="px-3 py-1.5 rounded-[4px] bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text-muted cursor-pointer"
                            >
                                {t("hub.communitymanagesettings_249")}
                            </button>
                            <button
                                type="button"
                                disabled={!transferTargetId || isTransferring}
                                onClick={onConfirmTransfer}
                                className="px-4 py-1.5 rounded-[4px] bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-xs font-bold text-black transition-colors cursor-pointer"
                            >
                                {isTransferring
                                    ? t("hub.transferring")
                                    : t("hub.communitymanagesettings_250")}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isDeleteModalOpen && (
                <div
                    onClick={() => {
                        if (!isDeleting) onCloseDeleteModal();
                    }}
                    className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md bg-surface border border-rose-500/50 rounded-[8px] p-5 shadow-2xl flex flex-col gap-4"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-rose-400">
                                <FontAwesomeIcon icon={faTrashCan} />
                                <span className="text-xs font-mono font-bold uppercase tracking-wider">
                                    {t("hub.communitymanagesettings_251")}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseDeleteModal}
                                className="text-text-muted hover:text-text cursor-pointer"
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        </div>

                        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded text-xs text-rose-300 leading-relaxed">
                            {t("hub.deleteWarning", { name: communityName, count: membersCount })}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-text-muted">
                                {t("hub.deleteConfirmPrompt", { name: communityName })}
                            </label>
                            <input
                                type="text"
                                value={deleteConfirmName}
                                onChange={(e) => onDeleteConfirmNameChange(e.target.value)}
                                placeholder={communityName}
                                className="h-8 px-3 rounded-[4px] bg-surface-inner border border-divider-primary text-xs text-text focus:outline-none focus:border-rose-400"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider-primary/40">
                            <button
                                type="button"
                                onClick={onCloseDeleteModal}
                                className="px-3 py-1.5 rounded-[4px] bg-surface-inner hover:bg-surface-hover text-xs font-semibold text-text-muted cursor-pointer"
                            >
                                {t("hub.communitymanagesettings_253")}
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting || !isDeleteNameMatched}
                                onClick={onConfirmDelete}
                                className="px-4 py-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold text-white transition-colors cursor-pointer"
                            >
                                {isDeleting
                                    ? t("hub.deleting")
                                    : t("hub.communitymanagesettings_254")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
