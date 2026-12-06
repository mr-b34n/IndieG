import React from "react";
import { X, Globe, Microphone, DiscordLogo } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { cn } from "@/shared/utils/cn";
import type {
    ParsedSquadVoiceMeta,
    SlotTelemetry,
    SquadGameVisual,
} from "../utils/squadHelpers";

export interface SquadLobbyPreviewProps {
    title: string;
    onTitleChange: (value: string) => void;
    onClose: () => void;
    titleInputRef: React.RefObject<HTMLInputElement | null>;
    resolvedGameName: string;
    region: string;
    previewVisual: SquadGameVisual;
    previewVoice: ParsedSquadVoiceMeta;
    previewSlots: SlotTelemetry;
}

export const SquadLobbyPreview: React.FC<SquadLobbyPreviewProps> = ({
    title,
    onTitleChange,
    onClose,
    titleInputRef,
    resolvedGameName,
    region,
    previewVisual,
    previewVoice,
    previewSlots,
}) => {
    const { t } = useTranslation();

    return (
        <div className="relative px-5 pt-4 pb-4 overflow-hidden shrink-0">
            <div
                className={cn(
                    "absolute inset-0 bg-gradient-to-r transition-all duration-300",
                    previewVisual.gradientClass
                )}
                aria-hidden="true"
            >
                <div className={cn("absolute inset-0 bg-gradient-to-br", previewVisual.glowClass)} />
            </div>

            <div className="relative z-10 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                        <label htmlFor="squad-title" id="create-squad-heading" className="sr-only">
                            {t("squad.createModal.titleLabel")}
                        </label>
                        <input
                            ref={titleInputRef}
                            id="squad-title"
                            type="text"
                            required
                            minLength={4}
                            maxLength={160}
                            value={title}
                            onChange={(e) => onTitleChange(e.target.value)}
                            placeholder={t("squad.createModal.titlePlaceholder")}
                            className="w-full bg-white/8 hover:bg-white/12 focus:bg-white/14 rounded-xl px-3 py-2 text-sm sm:text-base font-extrabold text-white placeholder:text-white/50 outline-none focus:ring-2 focus:ring-primary/70 transition-colors"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("squad.createModal.closeAria")}
                        className="size-9 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-sm text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0 text-[11px] font-semibold">
                        {resolvedGameName ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/16 backdrop-blur-xs text-sky-200 font-bold max-w-[190px]">
                                <span
                                    className={cn(
                                        "size-1.5 rounded-full shrink-0",
                                        previewVisual.accentClass
                                    )}
                                />
                                <span className="truncate">{resolvedGameName}</span>
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-white/55 font-medium">
                                {t("squad.createModal.noGameSelected")}
                            </span>
                        )}

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/12 text-white/90">
                            <Globe className="size-3 text-sky-300" />
                            <span>{region}</span>
                        </span>

                        {previewVoice.label && (
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-xs",
                                    previewVoice.channel === "discord"
                                        ? "bg-indigo-400/25 text-indigo-200"
                                        : "bg-emerald-400/20 text-emerald-300"
                                )}
                            >
                                {previewVoice.channel === "discord" ? (
                                    <DiscordLogo className="size-3" weight="fill" />
                                ) : (
                                    <Microphone className="size-3" weight="fill" />
                                )}
                                <span>{previewVoice.label}</span>
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {previewSlots.mode === "pips" ? (
                            <div className="flex items-center gap-1" aria-hidden="true">
                                {Array.from({ length: previewSlots.total }).map((_, idx) => (
                                    <span
                                        key={idx}
                                        className={cn(
                                            "w-1.5 h-3.5 rounded-full transition-colors",
                                            idx === 0 ? "bg-primary" : "bg-white/22"
                                        )}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div
                                className="w-12 h-1.5 rounded-full bg-white/18 overflow-hidden"
                                aria-hidden="true"
                            >
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${previewSlots.fillPercent}%` }}
                                />
                            </div>
                        )}
                        <span className="text-xs font-extrabold text-white tabular-nums">
                            1/{previewSlots.total}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
