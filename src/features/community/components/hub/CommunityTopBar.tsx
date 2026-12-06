import React, { useState } from "react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import {
    CaretRight as faChevronRight,
    MagnifyingGlass as faMagnifyingGlass,
    X as faXmark,
    CaretDown as faChevronDown,
    GameController as faGamepad,
} from "@phosphor-icons/react";
import type { CommunityData } from "@/features/community/types";

function SwitcherLogo({ src, alt }: { src?: string; alt: string }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) {
        return (
            <span className="w-4 h-4 rounded-[2px] bg-surface-inner flex items-center justify-center shrink-0">
                <FontAwesomeIcon icon={faGamepad} className="text-[9px] text-text-faint" />
            </span>
        );
    }
    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="w-4 h-4 rounded-[2px] object-cover shrink-0"
        />
    );
}

interface CommunityTopBarProps {
    community: CommunityData;
    communities: CommunityData[];
    isManageView: boolean;
    manageBreadcrumbTitle: string;
    showCommunitySwitcher: boolean;
    communitySwitcherRef: React.RefObject<HTMLDivElement | null>;
    resolvedGameSlug?: string;
    gameName?: string;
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
    searchQuery,
    onGoCommunities,
    onSelectCommunity,
    onToggleSwitcher,
    onCloseSwitcher,
    onNavigateNav,
    onGoGame,
    onSearchChange,
}: CommunityTopBarProps) {
    const { t } = useTranslation();
    const gameLabel = gameName || community.gameName || resolvedGameSlug || "";

    return (
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-divider-primary/40 pb-2.5 select-none">
            <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider flex-wrap">
                <button
                    type="button"
                    onClick={onGoCommunities}
                    className="text-text-muted hover:text-text cursor-pointer transition-colors"
                >
                    {t("community.headerTitle")}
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
                                {communities.length === 0 ? (
                                    <div className="px-2.5 py-2 text-[11px] text-text-muted text-center">
                                        {community.name}
                                    </div>
                                ) : (
                                    communities.map((c, idx) => (
                                        <button
                                            key={`${String(c.id)}-${idx}`}
                                            type="button"
                                            onClick={() => {
                                                onSelectCommunity(String(c.id));
                                                onCloseSwitcher();
                                            }}
                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-xs font-semibold text-left transition-colors cursor-pointer ${
                                                String(c.id) === String(community.id)
                                                    ? "bg-primary/10 text-primary font-bold"
                                                    : "text-text-muted hover:text-text hover:bg-surface-hover/60"
                                            }`}
                                        >
                                            <SwitcherLogo src={c.logo} alt={c.name} />
                                            <span className="truncate">{c.name}</span>
                                        </button>
                                    ))
                                )}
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
                            {t("hub.sidebarManage")}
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
                            title={t("hub.goToGamePage", { game: gameLabel })}
                        >
                            <FontAwesomeIcon icon={faGamepad} className="text-[10px]" />
                            <span className="uppercase">{t("hub.gamePrefix", { game: gameLabel })}</span>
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
                        placeholder={t("hub.searchInCommunity", { name: community.name })}
                        className="w-full h-7.5 pl-8 pr-7 bg-surface-inner hover:bg-surface-hover/60 focus:bg-surface border border-divider-primary/50 focus:border-primary rounded-[4px] text-xs font-medium text-text placeholder:text-text-faint focus:outline-none transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            aria-label={t("hub.clearSearch")}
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
