import React, { useEffect, useRef } from "react";
import { SlidersHorizontal, Check } from "@phosphor-icons/react";
import type { SquadStatus } from "@/shared/api/types";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { cn } from "@/shared/utils/cn";
import { SQUAD_REGIONS, type SquadVoiceOption } from "../utils/squadHelpers";

const STATUS_OPTIONS: readonly { value: "" | SquadStatus; labelKey: string }[] = [
    { value: "", labelKey: "squad.toolbar.statusAll" },
    { value: "open", labelKey: "squad.toolbar.statusOpen" },
    { value: "full", labelKey: "squad.toolbar.statusFull" },
    { value: "closed", labelKey: "squad.toolbar.statusClosed" },
];

const VOICE_FILTER_OPTIONS: readonly { value: "" | SquadVoiceOption; labelKey: string }[] = [
    { value: "", labelKey: "squad.toolbar.allVoices" },
    { value: "none", labelKey: "squad.voice.none" },
    { value: "game", labelKey: "squad.voice.inGame" },
    { value: "discord", labelKey: "squad.voice.discord" },
];

export interface SquadFilterPopoverProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    activeFilterCount: number;
    statusFilter: "" | SquadStatus;
    onStatusFilterChange: (status: "" | SquadStatus) => void;
    regionFilter: string;
    onRegionFilterChange: (region: string) => void;
    voiceFilter: "" | SquadVoiceOption;
    onVoiceFilterChange: (voice: "" | SquadVoiceOption) => void;
}

export const SquadFilterPopover: React.FC<SquadFilterPopoverProps> = ({
    isOpen,
    onOpenChange,
    activeFilterCount,
    statusFilter,
    onStatusFilterChange,
    regionFilter,
    onRegionFilterChange,
    voiceFilter,
    onVoiceFilterChange,
}) => {
    const { t } = useTranslation();
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
                onOpenChange(false);
            }
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onOpenChange(false);
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [isOpen, onOpenChange]);

    const resetSecondaryFilters = () => {
        onStatusFilterChange("");
        onRegionFilterChange("ALL");
        onVoiceFilterChange("");
    };

    return (
        <div ref={popoverRef} className="relative">
            <button
                type="button"
                onClick={() => onOpenChange(!isOpen)}
                title={t("squad.toolbar.filterTitle")}
                aria-label={t("squad.toolbar.filterAria")}
                aria-expanded={isOpen}
                className={cn(
                    "relative h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    activeFilterCount > 0 || isOpen
                        ? "bg-primary/15 text-primary"
                        : "bg-surface-inner hover:bg-surface-hover text-text-muted hover:text-text"
                )}
            >
                <SlidersHorizontal className="size-3.5" />
                {activeFilterCount > 0 && (
                    <span className="text-[11px] font-bold tabular-nums">{activeFilterCount}</span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-surface dark:bg-[#161922] text-text dark:text-white ring-1 ring-border/70 dark:ring-white/10 p-3.5 z-50 space-y-3.5">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-text-muted dark:text-white/60">
                                {t("squad.toolbar.statusHeading")}
                            </span>
                            {activeFilterCount > 0 && (
                                <button
                                    type="button"
                                    onClick={resetSecondaryFilters}
                                    className="text-[11px] font-semibold text-primary hover:text-primary-hover dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                                >
                                    {t("squad.toolbar.reset")}
                                </button>
                            )}
                        </div>
                        <div className="flex flex-col gap-1">
                            {STATUS_OPTIONS.map((opt) => {
                                const active = statusFilter === opt.value;
                                return (
                                    <button
                                        key={opt.value || "all"}
                                        type="button"
                                        onClick={() => onStatusFilterChange(opt.value)}
                                        className={cn(
                                            "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left",
                                            active
                                                ? "bg-primary/15 text-primary dark:bg-primary/20 dark:text-sky-300 font-semibold"
                                                : "text-text-muted hover:bg-surface-hover hover:text-text dark:text-white/80 dark:hover:bg-white/8 dark:hover:text-white"
                                        )}
                                    >
                                        <span>{t(opt.labelKey)}</span>
                                        {active && (
                                            <Check className="size-3.5 text-primary dark:text-sky-400" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-text-muted dark:text-white/60 block">
                            {t("squad.toolbar.regionHeading")}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {SQUAD_REGIONS.map((region) => {
                                const active = regionFilter === region;
                                return (
                                    <button
                                        key={region}
                                        type="button"
                                        onClick={() => onRegionFilterChange(region)}
                                        className={cn(
                                            "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                                            active
                                                ? "bg-primary text-white"
                                                : "bg-surface-inner text-text-muted hover:bg-surface-hover hover:text-text dark:bg-white/8 dark:text-white/75 dark:hover:bg-white/14 dark:hover:text-white"
                                        )}
                                    >
                                        {region === "ALL" ? t("squad.toolbar.allRegions") : region}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-text-muted dark:text-white/60 block">
                            {t("squad.toolbar.voiceHeading")}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                            {VOICE_FILTER_OPTIONS.map((opt) => {
                                const active = voiceFilter === opt.value;
                                return (
                                    <button
                                        key={opt.value || "all"}
                                        type="button"
                                        onClick={() => onVoiceFilterChange(opt.value)}
                                        className={cn(
                                            "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                                            active
                                                ? opt.value === "discord"
                                                    ? "bg-indigo-500 text-white"
                                                    : opt.value === "game"
                                                      ? "bg-emerald-500 text-white"
                                                      : "bg-primary text-white"
                                                : "bg-surface-inner text-text-muted hover:bg-surface-hover hover:text-text dark:bg-white/8 dark:text-white/75 dark:hover:bg-white/14 dark:hover:text-white"
                                        )}
                                    >
                                        {t(opt.labelKey)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
