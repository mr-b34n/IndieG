import { useState, useRef, useEffect } from "react";
import {
    CaretDown as ChevronDown,
    Check,
    Plus,
    SlidersHorizontal,
    SquaresFour as LayoutGrid,
    ListBullets as List,
} from "@phosphor-icons/react";
import type { CommunityTabKey } from "../types";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { TabBar } from "@/shared/components/ui/TabBar";

interface CommunityNavigatorProps {
    activeTab: CommunityTabKey;
    onTabChange: (tab: CommunityTabKey) => void;
    categories: string[];
    activeCategory: string | null;
    onCategoryChange: (cat: string | null) => void;
    viewMode: "grid" | "list";
    onViewModeChange: (mode: "grid" | "list") => void;
    onCreateClick?: () => void;
}

export const CommunityNavigator = ({
    activeTab,
    onTabChange,
    categories,
    activeCategory,
    onCategoryChange,
    viewMode,
    onViewModeChange,
    onCreateClick,
}: CommunityNavigatorProps) => {
    const { t } = useTranslation();
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target as Node)) {
                setIsFilterOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const getFilterLabel = () => {
        if (activeCategory) {
            return activeCategory;
        }
        return t("community.categoriesLabel");
    };

    return (
        <div className="w-full flex items-center justify-between gap-3 pt-1 pb-2 select-none">
            {/* Left: 2 Tabs (All / Joined) */}
            <TabBar<CommunityTabKey>
                items={[
                    { id: "discover", label: t("community.filterAll") },
                    { id: "joined", label: t("community.tabJoined") },
                ]}
                value={activeTab}
                onChange={(nextTab) => {
                    onCategoryChange(null);
                    onTabChange(nextTab);
                }}
                ariaLabel={t("community.headerTitle")}
                variant="segmented"
            />

            {/* Right: Create Button + Category Filter Chip + View Mode Switcher */}
            <div className="flex items-center gap-2 shrink-0">
                {onCreateClick && (
                    <button
                        type="button"
                        onClick={onCreateClick}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                    >
                        <Plus className="w-3.5 h-3.5" weight="bold" />
                        <span className="hidden sm:inline">
                            {t("community.createCommunity", { defaultValue: "Create Community" })}
                        </span>
                    </button>
                )}

                {/* Category Filter Dropdown */}
                {categories.length > 0 && (
                    <div ref={filterDropdownRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setIsFilterOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-inner hover:bg-surface-hover border border-border/60 text-xs font-medium text-text cursor-pointer transition-colors"
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                            <span className="truncate max-w-[100px]">{getFilterLabel()}</span>
                            <ChevronDown className="w-3 h-3 text-text-muted" />
                        </button>

                        {/* Dropdown Menu (Elevated surface) */}
                        {isFilterOpen && (
                            <div className="absolute right-0 top-full mt-2 w-52 bg-surface border border-border shadow-2xl rounded-xl z-50 p-1.5 flex flex-col gap-0.5 text-xs">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onCategoryChange(null);
                                        setIsFilterOpen(false);
                                    }}
                                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-left cursor-pointer transition-colors ${
                                        activeCategory === null
                                            ? "bg-surface-active text-text font-semibold"
                                            : "text-text-muted hover:text-text hover:bg-surface-hover"
                                    }`}
                                >
                                    <span>{t("community.allCategories")}</span>
                                    {activeCategory === null && <Check className="w-3.5 h-3.5 text-primary" />}
                                </button>

                                <div className="max-h-52 overflow-y-auto scrollbar-none flex flex-col gap-0.5 pt-1 mt-1 border-t border-border">
                                    {categories.map((cat, idx) => {
                                        const isSelected = activeCategory?.toLowerCase() === cat.toLowerCase();
                                        return (
                                            <button
                                                key={`${cat}-${idx}`}
                                                type="button"
                                                onClick={() => {
                                                    onCategoryChange(isSelected ? null : cat);
                                                    setIsFilterOpen(false);
                                                }}
                                                className={`flex items-center justify-between px-3 py-2 rounded-lg text-left cursor-pointer transition-colors ${
                                                    isSelected
                                                        ? "bg-surface-active text-text font-semibold"
                                                        : "text-text-muted hover:text-text hover:bg-surface-hover"
                                                }`}
                                            >
                                                <span>{cat}</span>
                                                {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* View Mode Switcher: Segmented container */}
                <div className="inline-flex items-center p-1 bg-surface-inner rounded-xl gap-1">
                    <button
                        type="button"
                        onClick={() => onViewModeChange("grid")}
                        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            viewMode === "grid"
                                ? "bg-brand-600 dark:bg-brand-700 text-white shadow-xs"
                                : "text-text-muted hover:text-text hover:bg-surface-hover/70"
                        }`}
                        title={t("community.viewGrid")}
                        aria-label={t("community.viewGrid")}
                    >
                        <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onViewModeChange("list")}
                        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            viewMode === "list"
                                ? "bg-brand-600 dark:bg-brand-700 text-white shadow-xs"
                                : "text-text-muted hover:text-text hover:bg-surface-hover/70"
                        }`}
                        title={t("community.viewList")}
                        aria-label={t("community.viewList")}
                    >
                        <List className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>
        </div>
    );
};
