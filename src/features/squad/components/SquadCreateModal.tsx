import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    CircleNotch,
    Globe,
    MagnifyingGlass,
    Microphone,
    Minus,
    NotePencil,
    Plus,
    Trophy,
    X,
} from "@phosphor-icons/react";
import type { CreateSquadDto } from "@/shared/api/types";
import { Switch } from "@/shared/components/ui/switch";
import { cn } from "@/shared/utils/cn";
import {
    SQUAD_REGIONS,
    buildSlotTelemetry,
    resolveSquadGameVisual,
    toGameSlug,
    type GameCatalogEntry,
} from "../utils/squadHelpers";

const SLOT_PRESETS = [2, 3, 4, 5] as const;

export interface SquadCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (payload: CreateSquadDto) => Promise<void>;
    isSubmitting: boolean;
    catalogGames: readonly GameCatalogEntry[];
    catalogMap: Map<string, GameCatalogEntry>;
}

export const SquadCreateModal: React.FC<SquadCreateModalProps> = ({
    isOpen,
    onClose,
    onSubmit,
    isSubmitting,
    catalogGames,
    catalogMap,
}) => {
    const [title, setTitle] = useState("");
    const [gameName, setGameName] = useState("");
    const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
    const [gameSearchQuery, setGameSearchQuery] = useState("");
    const [isGameSearchOpen, setIsGameSearchOpen] = useState(false);

    const [description, setDescription] = useState("");
    const [showNote, setShowNote] = useState(false);
    const [region, setRegion] = useState<string>("SEA");
    const [rankRequirement, setRankRequirement] = useState("");
    const [micRequired, setMicRequired] = useState(true);
    const [maxMembers, setMaxMembers] = useState(5);
    const [errorText, setErrorText] = useState<string | null>(null);
    const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);

    const dialogRef = useRef<HTMLDivElement>(null);
    const titleInputRef = useRef<HTMLInputElement>(null);
    const gameSearchWrapRef = useRef<HTMLDivElement>(null);

    // Escape key, focus management & body scroll lock
    useEffect(() => {
        if (!isOpen) return;
        const prevActive = document.activeElement as HTMLElement | null;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusTimer = window.setTimeout(() => {
            titleInputRef.current?.focus();
        }, 40);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                if (isGameSearchOpen) {
                    setIsGameSearchOpen(false);
                } else {
                    onClose();
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = prevOverflow;
            if (prevActive && typeof prevActive.focus === "function") {
                prevActive.focus();
            }
        };
    }, [isOpen, isGameSearchOpen, onClose]);

    // Close floating game search dropdown on outside click
    useEffect(() => {
        if (!isGameSearchOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (gameSearchWrapRef.current && !gameSearchWrapRef.current.contains(e.target as Node)) {
                setIsGameSearchOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [isGameSearchOpen]);

    const searchMatches = useMemo(() => {
        const q = gameSearchQuery.trim().toLowerCase();
        if (!q) return catalogGames.slice(0, 6);
        return catalogGames
            .filter((g) => g.name.toLowerCase().includes(q) || g.slug.toLowerCase().includes(q))
            .slice(0, 6);
    }, [catalogGames, gameSearchQuery]);

    const resolvedGameName = gameName.trim() || gameSearchQuery.trim();

    const previewVisual = useMemo(
        () => resolveSquadGameVisual(resolvedGameName || "Ludon Squad", selectedSlug, catalogMap),
        [resolvedGameName, selectedSlug, catalogMap]
    );

    const previewSlots = useMemo(
        () => buildSlotTelemetry(1, maxMembers, "open"),
        [maxMembers]
    );

    const hasPreviewArtwork = Boolean(
        previewVisual.artworkUrl && failedPreviewUrl !== previewVisual.artworkUrl
    );

    const handleSelectGame = (game: GameCatalogEntry) => {
        setGameName(game.name);
        setSelectedSlug(game.slug);
        setGameSearchQuery(game.name);
        setIsGameSearchOpen(false);
    };

    const handleClearGame = () => {
        setGameName("");
        setSelectedSlug(null);
        setGameSearchQuery("");
    };

    const resetForm = () => {
        setTitle("");
        setGameName("");
        setSelectedSlug(null);
        setGameSearchQuery("");
        setIsGameSearchOpen(false);
        setDescription("");
        setShowNote(false);
        setRegion("SEA");
        setRankRequirement("");
        setMicRequired(true);
        setMaxMembers(5);
        setErrorText(null);
    };

    const handleClose = () => {
        setErrorText(null);
        setIsGameSearchOpen(false);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalGame = resolvedGameName;
        const trimmedTitle = title.trim();
        if (!finalGame || trimmedTitle.length < 4) return;

        setErrorText(null);
        try {
            await onSubmit({
                gameName: finalGame,
                gameSlug: selectedSlug || toGameSlug(finalGame),
                title: trimmedTitle,
                description: description.trim() || undefined,
                region,
                rankRequirement: rankRequirement.trim() || undefined,
                micRequired,
                maxMembers,
            });
            resetForm();
            onClose();
        } catch (err: unknown) {
            setErrorText(err instanceof Error ? err.message : "Không thể tạo phòng tìm đội.");
        }
    };

    if (!isOpen) return null;

    const modalNode = (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-fade-in"
            onClick={handleClose}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-squad-heading"
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[540px] rounded-3xl bg-surface text-text shadow-2xl shadow-black/60 overflow-hidden flex flex-col max-h-[92vh] animate-zoom-in outline-none"
            >
                <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
                    {/* TOP BANNER: Direct Room Title Input + Auto Game Name Below Title + Live Slots */}
                    <div className="relative px-5 pt-4 pb-4 overflow-hidden shrink-0">
                        <div
                            className={cn(
                                "absolute inset-0 bg-gradient-to-r transition-all duration-300",
                                previewVisual.gradientClass
                            )}
                            aria-hidden="true"
                        >
                            {hasPreviewArtwork && previewVisual.artworkUrl ? (
                                <>
                                    <img
                                        src={previewVisual.artworkUrl}
                                        alt=""
                                        onError={() => setFailedPreviewUrl(previewVisual.artworkUrl)}
                                        className="w-full h-full object-cover object-center opacity-75 transition-opacity duration-300"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/45 via-[#0b111e]/80 to-[#0a0e17]/95" />
                                </>
                            ) : (
                                <div className={cn("absolute inset-0 bg-gradient-to-br", previewVisual.glowClass)} />
                            )}
                        </div>

                        <div className="relative z-10 space-y-2.5">
                            {/* Inline Editable Room Title + Floating Close Button */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <label htmlFor="squad-title" id="create-squad-heading" className="sr-only">
                                        Tiêu đề phòng tìm đội
                                    </label>
                                    <input
                                        ref={titleInputRef}
                                        id="squad-title"
                                        type="text"
                                        required
                                        minLength={4}
                                        maxLength={160}
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="Nhập tiêu đề phòng tại đây..."
                                        className="w-full bg-white/8 hover:bg-white/12 focus:bg-white/14 rounded-xl px-3 py-2 text-base font-extrabold text-white placeholder:text-white/50 outline-none focus:ring-2 focus:ring-primary/70 transition-colors"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={handleClose}
                                    aria-label="Đóng cửa sổ tạo phòng"
                                    className="size-9 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-sm text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>

                            {/* Below Title: Selected Game Name + Concise Badges (left) | Live Slot Pips (right) */}
                            <div className="flex items-center justify-between gap-3 pt-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0 text-[11px] font-semibold">
                                    {resolvedGameName ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/16 backdrop-blur-xs text-sky-200 font-bold max-w-[200px]">
                                            <span className={cn("size-1.5 rounded-full shrink-0", previewVisual.accentClass)} />
                                            <span className="truncate">{resolvedGameName}</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-white/55 font-medium">
                                            Chưa chọn tựa game
                                        </span>
                                    )}

                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/12 text-white/90">
                                        <Globe className="size-3 text-sky-300" />
                                        <span>{region}</span>
                                    </span>

                                    {rankRequirement.trim() && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                                            <Trophy className="size-3 text-amber-400" weight="fill" />
                                            <span className="max-w-[110px] truncate">{rankRequirement.trim()}</span>
                                        </span>
                                    )}

                                    {micRequired && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300">
                                            <Microphone className="size-3" weight="fill" />
                                            <span>Mic</span>
                                        </span>
                                    )}
                                </div>

                                {/* Live Slot Telemetry Pips */}
                                <div className="flex items-center gap-2 shrink-0">
                                    {previewSlots.mode === "pips" ? (
                                        <div className="flex items-center gap-1" aria-hidden="true">
                                            {Array.from({ length: previewSlots.total }).map((_, idx) => (
                                                <span
                                                    key={idx}
                                                    className={cn(
                                                        "w-1.5 h-3.5 rounded-full transition-colors",
                                                        idx === 0
                                                            ? "bg-primary shadow-[0_0_8px_rgba(22,136,232,0.65)]"
                                                            : "bg-white/22"
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="w-12 h-1.5 rounded-full bg-white/18 overflow-hidden" aria-hidden="true">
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

                    {/* BODY: Direct Game Search (no static chip picker) + Options + Left/Right Toggle Switch */}
                    <div className="p-5 space-y-4 overflow-y-auto">
                        {errorText && (
                            <div className="px-3.5 py-2.5 rounded-2xl bg-rose-500/12 text-rose-400 text-xs font-semibold">
                                {errorText}
                            </div>
                        )}

                        {/* Direct Game Search Input with Floating Results */}
                        <div ref={gameSearchWrapRef} className="relative">
                            <MagnifyingGlass className="size-4 text-text-faint absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                id="squad-game-search"
                                type="text"
                                required
                                autoComplete="off"
                                value={gameSearchQuery}
                                onFocus={() => setIsGameSearchOpen(true)}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setGameSearchQuery(val);
                                    setGameName(val);
                                    setSelectedSlug(null);
                                    setIsGameSearchOpen(true);
                                }}
                                placeholder="Tìm tựa game (VD: Counter-Strike 2, Valorant, Elden Ring...)"
                                aria-label="Tìm tựa game"
                                className="w-full h-10 bg-surface-inner rounded-2xl pl-10 pr-9 text-xs font-semibold text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                            {gameSearchQuery && (
                                <button
                                    type="button"
                                    onClick={handleClearGame}
                                    aria-label="Xóa tựa game"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full hover:bg-surface-hover text-text-faint hover:text-text flex items-center justify-center cursor-pointer"
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}

                            {/* Floating Search Suggestions (only while searching) */}
                            {isGameSearchOpen && searchMatches.length > 0 && (
                                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-2xl bg-surface dark:bg-[#161922] shadow-2xl shadow-black/40 p-1.5 max-h-52 overflow-y-auto space-y-0.5 animate-fade-in">
                                    {searchMatches.map((game) => {
                                        const visual = resolveSquadGameVisual(game.name, game.slug, catalogMap);
                                        const isSelected = selectedSlug === game.slug;
                                        return (
                                            <button
                                                key={game.slug}
                                                type="button"
                                                onClick={() => handleSelectGame(game)}
                                                className={cn(
                                                    "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer",
                                                    isSelected
                                                        ? "bg-primary/15 text-primary"
                                                        : "text-text hover:bg-surface-hover"
                                                )}
                                            >
                                                <span
                                                    className={cn("size-2 rounded-full shrink-0", visual.accentClass)}
                                                />
                                                <span className="truncate flex-1">{game.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Region Pills + Slot Count Stepper */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <span className="text-[11px] font-bold text-text-muted pl-1 block">Khu vực</span>
                                <div className="flex items-center gap-1 flex-wrap">
                                    {SQUAD_REGIONS.filter((r) => r !== "ALL").map((r) => (
                                        <button
                                            key={r}
                                            type="button"
                                            onClick={() => setRegion(r)}
                                            className={cn(
                                                "h-8 px-2.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer",
                                                region === r
                                                    ? "bg-primary text-white shadow-xs shadow-primary/25"
                                                    : "bg-surface-inner text-text-muted hover:bg-surface-hover hover:text-text"
                                            )}
                                        >
                                            {r}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <span className="text-[11px] font-bold text-text-muted pl-1 block">
                                    Số lượng thành viên
                                </span>
                                <div className="flex items-center gap-1">
                                    {SLOT_PRESETS.map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            onClick={() => setMaxMembers(n)}
                                            className={cn(
                                                "size-8 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer",
                                                maxMembers === n
                                                    ? "bg-primary text-white shadow-xs shadow-primary/25"
                                                    : "bg-surface-inner text-text-muted hover:bg-surface-hover hover:text-text"
                                            )}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                    <div className="inline-flex items-center bg-surface-inner rounded-xl h-8 px-1 gap-0.5 ml-auto">
                                        <button
                                            type="button"
                                            aria-label="Giảm số thành viên"
                                            onClick={() => setMaxMembers((v) => Math.max(2, v - 1))}
                                            className="size-6 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center cursor-pointer"
                                        >
                                            <Minus className="size-3" />
                                        </button>
                                        <span className="w-6 text-center text-xs font-extrabold tabular-nums text-text">
                                            {maxMembers}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Tăng số thành viên"
                                            onClick={() => setMaxMembers((v) => Math.min(16, v + 1))}
                                            className="size-6 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center cursor-pointer"
                                        >
                                            <Plus className="size-3" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Rank Input */}
                        <div className="relative">
                            <Trophy className="size-3.5 text-amber-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                id="squad-rank"
                                type="text"
                                maxLength={60}
                                value={rankRequirement}
                                onChange={(e) => setRankRequirement(e.target.value)}
                                placeholder="Yêu cầu rank (tuỳ chọn: Gold+, 15k+, Tự do...)"
                                aria-label="Yêu cầu rank"
                                className="w-full h-9 bg-surface-inner rounded-2xl pl-9 pr-3.5 text-xs font-medium text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                        </div>

                        {/* Toggle Options: Title + Left/Right Sliding Switch */}
                        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-surface-inner">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Microphone
                                    className={cn(
                                        "size-4 shrink-0 transition-colors",
                                        micRequired ? "text-emerald-500" : "text-text-faint"
                                    )}
                                    weight={micRequired ? "fill" : "regular"}
                                />
                                <span className="text-xs font-bold text-text">Yêu cầu có Mic / Voice</span>
                            </div>
                            <Switch
                                checked={micRequired}
                                onCheckedChange={setMicRequired}
                                aria-label="Yêu cầu có Mic / Voice"
                                className="border-0"
                            />
                        </div>

                        {/* Optional Collapsible Note */}
                        {showNote ? (
                            <textarea
                                id="squad-desc"
                                rows={2}
                                maxLength={1000}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Ghi chú thêm: khung giờ chơi, link Discord, phong cách chơi..."
                                aria-label="Ghi chú thêm"
                                className="w-full bg-surface-inner rounded-2xl px-4 py-2.5 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowNote(true)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-primary transition-colors cursor-pointer pl-1"
                            >
                                <NotePencil className="size-3.5" />
                                <span>Thêm ghi chú / Discord (tuỳ chọn)</span>
                            </button>
                        )}

                        {/* Clean Action Bar */}
                        <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="h-9 px-4 rounded-full bg-surface-inner hover:bg-surface-hover text-xs font-bold text-text-muted hover:text-text transition-colors cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || !resolvedGameName || title.trim().length < 4}
                                className="h-9 px-5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-primary/30 transition-colors cursor-pointer"
                            >
                                {isSubmitting && <CircleNotch className="size-3.5 animate-spin" />}
                                <span>Mở phòng ngay</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );

    return typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode;
};
