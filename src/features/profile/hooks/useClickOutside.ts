import { useEffect, type RefObject } from "react";

/**
 * Calls `onOutside` when a click happens outside of `ref` or when Escape is pressed.
 * Replaces ad-hoc global window listeners scattered across a component.
 */
export function useClickOutside<T extends HTMLElement>(ref: RefObject<T | null>, onOutside: () => void, active = true) {
    useEffect(() => {
        if (!active) return;
        const handleClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                onOutside();
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onOutside();
            }
        };
        document.addEventListener("mousedown", handleClick);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClick);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [ref, onOutside, active]);
}
