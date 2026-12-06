import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppIcon } from "@/shared/components/ui/Icon";
import {
    GameController,
    Plus,
    Trash,
    Clock,
    CaretRight,
    Star,
    PencilSimple,
    Check,
    X,
    CircleNotch,
} from "@phosphor-icons/react";
import type { CreateLibraryGameDto, LibraryGameDto } from "@/shared/api/types";
import { mapGameDtoToGameData } from "@/shared/api/types";
import { useGamesQuery } from "@/shared/api/useQueries";
import {
    LibraryGameModal,
    extractGamesList,
    slugifyGameName,
    type GameData,
} from "@/features/game";
import type { LibraryGame } from "../../types";
import { useTranslation, type TranslateFn } from "@/shared/hooks/useTranslate";

interface GamesTabProps {
    games?: LibraryGame[];
    rawLibraryGames?: LibraryGameDto[];
    isLoading?: boolean;
    isOwnProfile?: boolean;
    onSaveGame?: (payload: { id?: string; dto: CreateLibraryGameDto }) => Promise<void>;
    onAddGame?: (game: { name: string; hours?: number; rank?: string; logo?: string }) => Promise<void> | void;
    onDeleteGame?: (id: string | number) => Promise<void> | void;
    deletingGameId?: string | null;
    isSubmitting?: boolean;
    t?: TranslateFn;
}

export const GamesTab = ({
    games,
    rawLibraryGames = [],
    isLoading = false,
    isOwnProfile = false,
    onSaveGame,
    onAddGame,
    onDeleteGame,
    deletingGameId = null,
    isSubmitting = false,
    t: propT,
}: GamesTabProps) => {
    const { t: hookT } = useTranslation();
    const t = propT || hookT;
    const navigate = useNavigate();

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<LibraryGameDto | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const { data: apiGamesData } = useGamesQuery(
        { limit: 50 },
        { enabled: isOwnProfile && isAddModalOpen }
    );

    const catalogGames = useMemo<GameData[]>(() => {
        return extractGamesList(apiGamesData).map((item) => mapGameDtoToGameData(item));
    }, [apiGamesData]);

    const handleNavigateToGame = (game: LibraryGame) => {
        const targetSlug =
            game.slug ||
            (game.gameAppid ? String(game.gameAppid).trim() : "") ||
            slugifyGameName(game.name);
        navigate({ to: "/game/$gameSlug", params: { gameSlug: targetSlug } });
    };

    const handleOpenAddModal = () => {
        setEditingEntry(null);
        setIsAddModalOpen(true);
    };

    const handleOpenEditModal = (gameId?: string | number) => {
        if (gameId === undefined) return;
        const found = rawLibraryGames.find((entry) => entry.id === String(gameId)) || null;
        if (!found) return;
        setEditingEntry(found);
        setIsAddModalOpen(true);
    };

    const handleCloseAddModal = () => {
        setIsAddModalOpen(false);
        setEditingEntry(null);
    };

    const handleSaveModal = async (payload: { id?: string; dto: CreateLibraryGameDto }) => {
        if (onSaveGame) {
            await onSaveGame(payload);
            return;
        }
        if (onAddGame && !payload.id) {
            await onAddGame({
                name: payload.dto.name,
                hours: payload.dto.hours,
                rank: payload.dto.rank,
                logo: payload.dto.logo,
            });
        }
    };

    const displayGames = games && games.length > 0 ? games : [];
    const featuredGame = displayGames.find((g) => g.isFeatured) || displayGames[0];
    const otherGames = featuredGame ? displayGames.filter((g) => g.id !== featuredGame.id) : [];
    const masteredCount = displayGames.filter(
        (g) => (g.completion ?? 0) === 100 || (g.rank || "").toLowerCase().includes("master")
    ).length;

    return (
        <div className="flex flex-col gap-5 w-full animate-fade-in">
            {isLoading ? (
                <div className="bg-surface rounded-2xl p-6 flex flex-col gap-4">
                    <div className="h-56 w-full rounded-2xl skeleton-fb" />
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="aspect-[2/3] rounded-xl skeleton-fb" />
                        ))}
                    </div>
                </div>
            ) : displayGames.length === 0 ? (
                <div className="w-full bg-surface rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-2xl">
                        <AppIcon icon={GameController} />
                    </div>
                    <h4 className="text-base font-bold text-text">
                        {t("profile.empty.gamesTitle", { defaultValue: "Thư viện trống" })}
                    </h4>
                    <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                        {isOwnProfile
                            ? t("profile.empty.gamesDesc", { defaultValue: "Chưa có tựa game nào trong thư viện của bạn." })
                            : t("profile.empty.gamesDescOther", { defaultValue: "Người dùng này chưa thêm game vào thư viện." })}
                    </p>
                    {isOwnProfile && (onSaveGame || onAddGame) && (
                        <button
                            type="button"
                            onClick={handleOpenAddModal}
                            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                            <AppIcon icon={Plus} />
                            <span>{t("profile.addGameBtn", { defaultValue: "Thêm game vào thư viện" })}</span>
                        </button>
                    )}
                </div>
            ) : (
                <div className="flex flex-col gap-5 bg-surface rounded-2xl p-5 sm:p-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-col">
                            <h3 className="text-base font-bold text-text">
                                {t("profile.libraryHeader")}
                            </h3>
                            <p className="text-xs text-text-muted">
                                {t("profile.librarySubtitle")}
                            </p>
                        </div>

                        <div className="flex items-center gap-4 tabular-nums">
                            <div className="flex flex-col items-end">
                                <span className="text-base font-extrabold text-text leading-none">{masteredCount}</span>
                                <span className="text-[11px] font-medium text-gold-400">{t("profile.masteredLabel")}</span>
                            </div>
                            <div className="h-6 w-px bg-border-subtle" />
                            <div className="flex flex-col items-end">
                                <span className="text-base font-extrabold text-text leading-none">{displayGames.length}</span>
                                <span className="text-[11px] font-medium text-text-muted">{t("profile.totalLabel")}</span>
                            </div>
                            {isOwnProfile && (onSaveGame || onAddGame) && (
                                <button
                                    type="button"
                                    onClick={handleOpenAddModal}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                    <AppIcon icon={Plus} className="text-xs" />
                                    <span className="hidden sm:inline">{t("profile.addGameBtn")}</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Featured Game Atmospheric Strip */}
                    {featuredGame && (
                        <div className="w-full rounded-2xl overflow-hidden relative group min-h-[240px] sm:min-h-[268px] flex bg-surface-inner">
                            <div className="absolute inset-0 z-0">
                                {(featuredGame.banner || featuredGame.logo) && (
                                    <img
                                        src={featuredGame.banner || featuredGame.logo}
                                        alt={t("profile.bannerAlt")}
                                        className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 ease-out opacity-30"
                                        onError={(e) => {
                                            (e.currentTarget as HTMLImageElement).style.display = "none";
                                        }}
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-r from-surface-inner via-surface-inner/85 to-transparent" />
                                <div className="absolute inset-0 bg-gradient-to-t from-surface-inner via-transparent to-transparent" />
                            </div>

                            <div className="relative z-10 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-end justify-between gap-5 w-full">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                                    <div className="relative shrink-0">
                                        <img
                                            src={featuredGame.logo}
                                            alt={featuredGame.name}
                                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-lg bg-surface"
                                            onError={(e) => {
                                                (e.currentTarget as HTMLImageElement).src =
                                                    "https://api.dicebear.com/7.x/identicon/svg?seed=game";
                                            }}
                                        />
                                        {(featuredGame.completion === 100 || (featuredGame.rank || "").toLowerCase().includes("master")) && (
                                            <div className="absolute -bottom-2 -right-2 w-7 h-7 bg-surface rounded-full flex items-center justify-center shadow-md">
                                                <AppIcon icon={Star} className="text-gold-400 text-xs" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="font-extrabold text-text text-xl sm:text-2xl tracking-tight">
                                                {featuredGame.name}
                                            </h4>
                                            {featuredGame.rank && (
                                                <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary text-[11px] font-bold">
                                                    {featuredGame.rank}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text-muted tabular-nums">
                                            <div className="flex items-center gap-1.5 bg-surface px-2.5 py-1 rounded-xl">
                                                <AppIcon icon={Clock} className="text-primary text-xs" />
                                                <span className="text-text">
                                                    {t("profile.hoursPlayedShort", { hours: featuredGame.hours ?? 0 })}
                                                </span>
                                            </div>
                                            {featuredGame.difficulty && (
                                                <div className="flex items-center gap-1.5 bg-surface px-2.5 py-1 rounded-xl">
                                                    <span>{t("profile.difficultyLabel")}</span>
                                                    <span className="text-accent-400 font-bold">{featuredGame.difficulty}</span>
                                                </div>
                                            )}
                                        </div>

                                        {featuredGame.achievements && (
                                            <div className="mt-1 flex flex-col gap-1.5 w-full max-w-xs bg-surface p-3 rounded-xl tabular-nums">
                                                <div className="flex justify-between text-[11px] font-semibold text-text-muted">
                                                    <span>{t("profile.achievementProgressLabel")}</span>
                                                    <span className="text-gold-400 font-bold">
                                                        {typeof featuredGame.achievements === "object"
                                                            ? `${featuredGame.achievements.current} / ${featuredGame.achievements.total}`
                                                            : featuredGame.achievements}
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full bg-surface-inner rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-primary rounded-full"
                                                        style={{ width: `${featuredGame.completion ?? 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="shrink-0 self-start md:self-end flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleNavigateToGame(featuredGame)}
                                        className="group flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs transition-colors cursor-pointer active:scale-95"
                                    >
                                        <span>{t("profile.gameHubBtn")}</span>
                                        <AppIcon
                                            icon={CaretRight}
                                            className="text-xs group-hover:translate-x-0.5 transition-transform"
                                        />
                                    </button>
                                    {isOwnProfile && onSaveGame && featuredGame.id !== undefined && (
                                        <button
                                            type="button"
                                            onClick={() => handleOpenEditModal(featuredGame.id)}
                                            title={t("game.myGames.editEntry")}
                                            className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text transition-colors cursor-pointer text-xs"
                                        >
                                            <AppIcon icon={PencilSimple} />
                                        </button>
                                    )}
                                    {isOwnProfile && onDeleteGame && featuredGame.id !== undefined && (
                                        confirmDeleteId === String(featuredGame.id) ? (
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    disabled={deletingGameId === String(featuredGame.id)}
                                                    onClick={() => {
                                                        const id = featuredGame.id;
                                                        setConfirmDeleteId(null);
                                                        if (id !== undefined) onDeleteGame(id);
                                                    }}
                                                    title={t("common.confirm", { defaultValue: "Xác nhận xóa" })}
                                                    className="p-2 rounded-xl bg-accent-500 text-white hover:opacity-90 disabled:opacity-50 transition-colors cursor-pointer text-xs"
                                                >
                                                    <AppIcon icon={deletingGameId === String(featuredGame.id) ? CircleNotch : Check} className={deletingGameId === String(featuredGame.id) ? "animate-spin" : ""} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(null)}
                                                    title={t("common.cancel", { defaultValue: "Hủy" })}
                                                    className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text transition-colors cursor-pointer text-xs"
                                                >
                                                    <AppIcon icon={X} />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={deletingGameId === String(featuredGame.id)}
                                                onClick={() => setConfirmDeleteId(String(featuredGame.id))}
                                                title={t("profile.removeFromLibrary")}
                                                className="p-2 rounded-xl bg-surface hover:bg-accent-500/12 disabled:opacity-45 text-text-muted hover:text-accent-400 transition-colors cursor-pointer text-xs"
                                            >
                                                <AppIcon icon={deletingGameId === String(featuredGame.id) ? CircleNotch : Trash} className={deletingGameId === String(featuredGame.id) ? "animate-spin" : ""} />
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Borderless Poster Grid */}
                    {otherGames.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
                            {otherGames.map((game) => (
                                <div key={game.id || game.name} className="group flex flex-col gap-1.5 relative">
                                    <div
                                        onClick={() => handleNavigateToGame(game)}
                                        className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-surface-inner cursor-pointer"
                                    >
                                        <img
                                            src={game.logo || game.banner || game.coverUrl || game.iconUrl}
                                            alt={game.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            onError={(e) => {
                                                (e.currentTarget as HTMLImageElement).src =
                                                    "https://api.dicebear.com/7.x/identicon/svg?seed=" +
                                                    encodeURIComponent(game.name);
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                                        <div className="absolute bottom-0 inset-x-0 p-3 flex flex-col gap-0.5 tabular-nums">
                                            <h4 className="font-bold text-xs text-white truncate leading-tight">
                                                {game.name}
                                            </h4>
                                            <div className="flex items-center justify-between text-[11px] font-medium text-white/75">
                                                <span>{t("profile.hoursShortUnit", { hours: game.hours })}</span>
                                                {game.completion !== undefined && (
                                                    <span className={game.completion === 100 ? "text-gold-400 font-bold" : "text-primary font-bold"}>
                                                        {game.completion}%
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {(game.completion === 100 || (game.rank || "").toLowerCase().includes("master")) && (
                                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center">
                                                <AppIcon icon={Star} className="text-gold-400 text-[10px]" />
                                            </div>
                                        )}
                                    </div>

                                    {isOwnProfile && (onSaveGame || onDeleteGame) && game.id !== undefined && (
                                        <div className="self-end flex items-center gap-1">
                                            {onSaveGame && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleOpenEditModal(game.id);
                                                    }}
                                                    title={t("game.myGames.editEntry")}
                                                    className="text-text-faint hover:text-text text-xs transition-colors p-1 cursor-pointer"
                                                >
                                                    <AppIcon icon={PencilSimple} />
                                                </button>
                                            )}
                                            {onDeleteGame && (
                                                confirmDeleteId === String(game.id) ? (
                                                    <div className="flex items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            disabled={deletingGameId === String(game.id)}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setConfirmDeleteId(null);
                                                                if (game.id !== undefined) onDeleteGame(game.id);
                                                            }}
                                                            title={t("common.confirm", { defaultValue: "Xác nhận xóa" })}
                                                            className="w-6 h-6 rounded-md bg-accent-500 text-white flex items-center justify-center text-[11px] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                                                        >
                                                            <AppIcon icon={deletingGameId === String(game.id) ? CircleNotch : Check} className={deletingGameId === String(game.id) ? "animate-spin" : ""} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setConfirmDeleteId(null);
                                                            }}
                                                            title={t("common.cancel", { defaultValue: "Hủy" })}
                                                            className="w-6 h-6 rounded-md bg-surface-inner text-text-muted hover:text-text flex items-center justify-center text-[11px] cursor-pointer"
                                                        >
                                                            <AppIcon icon={X} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={deletingGameId === String(game.id)}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setConfirmDeleteId(String(game.id));
                                                        }}
                                                        title={t("profile.removeFromLibrary")}
                                                        className="text-text-faint hover:text-accent-400 disabled:opacity-45 text-xs transition-colors p-1 cursor-pointer"
                                                    >
                                                        <AppIcon icon={deletingGameId === String(game.id) ? CircleNotch : Trash} className={deletingGameId === String(game.id) ? "animate-spin" : ""} />
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Shared Add / Edit Library Game Modal (Steam/Catalog Search + Manual) */}
            <LibraryGameModal
                isOpen={isAddModalOpen}
                onClose={handleCloseAddModal}
                editingEntry={editingEntry}
                catalogGames={catalogGames}
                existingLibraryGames={rawLibraryGames}
                isSubmitting={isSubmitting}
                onSave={handleSaveModal}
            />
        </div>
    );
};

export { GamesTab as LibraryTab };
