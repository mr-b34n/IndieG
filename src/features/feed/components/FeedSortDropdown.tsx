import { useState, useRef, useEffect } from "react";
import { CaretDown as ChevronDown, Check, Fire as Flame, Clock } from "@phosphor-icons/react";
import { useTranslation } from "@/shared/hooks/useTranslate";

export type FeedSortOption = "latest" | "popular" | "discussed";

interface FeedSortDropdownProps {
    value: FeedSortOption;
    onChange: (val: FeedSortOption) => void;
}

export const FeedSortDropdown = ({ value, onChange }: FeedSortDropdownProps) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const options: { id: FeedSortOption; labelKey: string; icon: typeof Clock }[] = [
        { id: "popular", labelKey: "feed.sortPopular", icon: Flame },
        { id: "latest", labelKey: "feed.sortLatest", icon: Clock },
    ];

    const currentOption = options.find((o) => o.id === value) || options[0];
    const CurrentIcon = currentOption.icon;

    return (
        <div className="relative inline-block text-left" ref={containerRef}>
            {/* Trigger */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
                <CurrentIcon className="w-3.5 h-3.5 text-primary" />
                <span>{t(currentOption.labelKey)}</span>
                <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                    }`}
                />
            </button>

            {/* Menu */}
            {isOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-full mt-1 w-36 bg-surface border border-border rounded-lg shadow-xl z-50 overflow-hidden animate-dropdown p-1 flex flex-col gap-0.5"
                >
                    {options.map((opt) => {
                        const isSelected = opt.id === value;
                        const OptIcon = opt.icon;
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={isSelected}
                                onClick={() => {
                                    onChange(opt.id);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
                                    isSelected
                                        ? "bg-primary/10 text-primary font-semibold"
                                        : "hover:bg-surface-hover text-text"
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <OptIcon className="w-3.5 h-3.5 opacity-70" />
                                    <span>{t(opt.labelKey)}</span>
                                </div>
                                {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
