import React, { useRef } from "react";
import { cn } from "@/shared/utils/cn";
import { getNextTabIndex, type TabBarItem } from "./tabBarUtils";

export type { TabBarItem };
export type TabBarVariant = "segmented" | "pill";
export type TabBarLayout = "fit" | "scroll" | "wrap" | "equal";
export type TabBarSize = "sm" | "md";

export interface TabBarProps<T extends string = string> {
    items: readonly TabBarItem<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel?: string;
    variant?: TabBarVariant;
    layout?: TabBarLayout;
    size?: TabBarSize;
    elevated?: boolean;
    className?: string;
    tabClassName?: string;
}

const CONTAINER_VARIANT_CLASSES: Record<TabBarVariant, string> = {
    segmented: "rounded-xl p-1 gap-1",
    pill: "rounded-full p-1 gap-0.5",
};

const ITEM_VARIANT_CLASSES: Record<TabBarVariant, string> = {
    segmented: "rounded-lg",
    pill: "rounded-full",
};

const LAYOUT_CLASSES: Record<TabBarLayout, string> = {
    fit: "inline-flex items-center max-w-full",
    scroll: "inline-flex items-center max-w-full min-w-0 overflow-x-auto scrollbar-none",
    wrap: "inline-flex flex-wrap items-center max-w-full",
    equal: "grid grid-flow-col auto-cols-fr w-full",
};

const SIZE_CLASSES: Record<TabBarSize, string> = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-3.5 py-2 text-xs",
};

/**
 * Shared accessible segmented / pill tab bar using unified Ludon semantic color tokens.
 */
export function TabBar<T extends string>({
    items,
    value,
    onChange,
    ariaLabel,
    variant = "segmented",
    layout = "fit",
    size = "sm",
    elevated = false,
    className,
    tabClassName,
}: TabBarProps<T>) {
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        const nextIndex = getNextTabIndex(e.key, index, items);
        if (nextIndex === null) return;
        e.preventDefault();
        const nextItem = items[nextIndex];
        onChange(nextItem.id);
        tabRefs.current[nextItem.id]?.focus();
    };

    return (
        <div
            role="tablist"
            aria-orientation="horizontal"
            aria-label={ariaLabel}
            className={cn(
                "select-none",
                elevated ? "bg-surface-inner/95 backdrop-blur-md shadow-md" : "bg-surface-inner",
                CONTAINER_VARIANT_CLASSES[variant],
                LAYOUT_CLASSES[layout],
                className
            )}
        >
            {items.map((item, idx) => {
                const isActive = value === item.id;

                return (
                    <button
                        key={item.id}
                        ref={(el) => {
                            tabRefs.current[item.id] = el;
                        }}
                        id={item.tabId}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls={item.ariaControls}
                        tabIndex={isActive ? 0 : -1}
                        disabled={item.disabled}
                        onKeyDown={(e) => handleKeyDown(e, idx)}
                        onClick={() => {
                            if (!item.disabled) onChange(item.id);
                        }}
                        className={cn(
                            "inline-flex items-center justify-center gap-1.5 font-bold whitespace-nowrap transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 disabled:pointer-events-none",
                            ITEM_VARIANT_CLASSES[variant],
                            SIZE_CLASSES[size],
                            isActive
                                ? "bg-brand-600 dark:bg-brand-700 text-white shadow-xs"
                                : "text-text-muted hover:text-text hover:bg-surface-hover/70",
                            tabClassName
                        )}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                        {item.badgeDot && (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "w-1.5 h-1.5 rounded-full shrink-0",
                                    isActive ? "bg-white" : "bg-primary"
                                )}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
