import React from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import {
    CaretRight as faChevronRight,
    MagnifyingGlass as faMagnifyingGlass,
    X as faXmark,
    CaretDown as faChevronDown,
    GameController as faGamepad,
} from "@phosphor-icons/react";
import type { CommunityData } from "@/features/community/types";

interface CommunityTopBarProps {
    community: CommunityData;
    communities: CommunityData[];
    isManageView: boolean;
    manageBreadcrumbTitle: string;
    showCommunitySwitcher: boolean;
    communitySwitcherRef: React.RefObject<HTMLDivElement | null>;
    resolvedGameSlug?: string;
    gameName?: string;
    isVi: boolean;
    searchQuery: string;
    onGoCommunities: () => void;
    onSelectCommunity: (communityId: string) => void;
    onToggleSwitcher: () => void;
    onCloseSwitcher: () => void;
    onNavigateNav: (navId: string) => void;
    onGoGame: (slug: string) => void;
    onSearchChange: (q: string) => void;
}

export function CommunityTopBar({
    community,
    communities,
    isManageView,
    manageBreadcrumbTitle,
    showCommunitySwitcher,
    communitySwitcherRef,
    resolvedGameSlug,
    gameName,
    isVi,
    searchQuery,
    onGoCommunities,
    onSelectCommunity,
    onToggleSwitcher,
    onCloseSwitcher,
    onNavigateNav,
    onGoGame,
    onSearchChange,
}: CommunityTopBarProps) {
    return (
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-divider-primary/40 pb-2.5 select-none">
            <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider flex-wrap">
                <button
                    type="button"
                    onClick={onGoCommunities}
                    className="text-text-muted hover:text-text cursor-pointer transition-colors"
                >
                    COMMUNITIES
                </button>
                <FontAwesomeIcon icon={faChevronRight} className="text-[8px] text-text-faint" />
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => {
                            if (isManageView) {
                                onNavigateNav("home");
                            } else {
                                onToggleSwitcher();
                            }
                        }}
                        className="text-primary hover:underline cursor-pointer flex items-center gap-1.5 uppercase font-bold"
                    >
                        <span>{community.name}</span>
                        {!isManageView && <FontAwesomeIcon icon={faChevronDown} className="text-[8px]" />}
                    </button>

                    {showCommunitySwitcher && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={onCloseSwitcher} />
                            <div
                                ref={communitySwitcherRef}
                                className="absolute left-0 top-full mt-1.5 w-52 bg-surface border border-divider-primary rounded-[6px] shadow-2xl z-50 p-1 flex flex-col gap-0.5 max-h-60 overflow-y-auto overscroll-contain"
                            >
                                {communities.map((c, idx) => (
                                    <button
                                        key={`${c.id}-${idx}`}
                                        type="button"
                                        onClick={() => {
                                            onSelectCommunity(String(c.id));
                                            onCloseSwitcher();
                                        }}
                                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-xs font-semibold text-left transition-colors cursor-pointer ${
                                            c.id === community.id
                                                ? "bg-primary/10 text-primary font-bold"
                                                : "text-text-muted hover:text-text hover:bg-surface-hover/60"
                                        }`}
                                    >
                                        <img src={c.logo} alt={c.name} className="w-4 h-4 rounded-[2px] object-cover" />
                                        <span className="truncate">{c.name}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {isManageView && (
                    <>
                        <FontAwesomeIcon icon={faChevronRight} className="text-[8px] text-text-faint" />
                        <button
                            type="button"
                            onClick={() => onNavigateNav("manage-overview")}
                            className="text-text-muted hover:text-text cursor-pointer transition-colors"
                        >
                            MANAGE
                        </button>
                        <FontAwesomeIcon icon={faChevronRight} className="text-[8px] text-text-faint" />
                        <span className="text-primary uppercase font-bold">{manageBreadcrumbTitle}</span>
                    </>
                )}

                {resolvedGameSlug && (
                    <div className="flex items-center gap-2">
                        <span className="text-text-faint">•</span>
                        <button
                            type="button"
                            onClick={() => onGoGame(resolvedGameSlug)}
                            className="flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 hover:border-primary text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                            title={
                                isVi
                                    ? `Đến trang game ${gameName || community.gameName || resolvedGameSlug}`
                                    : `Go to game page for ${gameName || community.gameName || resolvedGameSlug}`
                            }
                        >
                            <FontAwesomeIcon icon={faGamepad} className="text-[10px]" />
                            <span className="uppercase">Game: {gameName || community.gameName || resolvedGameSlug}</span>
                        </button>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <div className="relative w-36 sm:w-56">
                    <FontAwesomeIcon
                        icon={faMagnifyingGlass}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint text-xs"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={`Search in ${community.name}...`}
                        className="w-full h-7.5 pl-8 pr-7 bg-surface-inner hover:bg-surface-hover/60 focus:bg-surface border border-divider-primary/50 focus:border-primary rounded-[4px] text-xs font-medium text-text placeholder:text-text-faint focus:outline-none transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-text-faint hover:text-text cursor-pointer"
                        >
                            <FontAwesomeIcon icon={faXmark} className="text-xs" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
