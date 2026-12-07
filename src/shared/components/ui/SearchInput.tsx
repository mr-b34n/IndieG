import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { cn } from "@/shared/utils/cn";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

/**
 * Shared local search input with leading search icon and optional clear button.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  onClear,
  className,
  inputClassName,
  autoFocus,
  disabled,
  ariaLabel,
}: SearchInputProps) {
  const handleClear = () => {
    onChange("");
    onClear?.();
  };

  return (
    <div
      className={cn(
        "relative flex items-center w-full rounded-xl bg-surface-inner border border-border/60 focus-within:border-primary/60 transition-colors",
        className
      )}
    >
      <MagnifyingGlass
        size={16}
        weight="bold"
        className="absolute left-3 text-text-muted pointer-events-none shrink-0"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          "w-full bg-transparent py-2 pl-9 pr-8 text-sm text-text placeholder:text-text-muted focus:outline-none disabled:opacity-50",
          inputClassName
        )}
      />
      {value.length > 0 && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2.5 p-0.5 rounded-full text-text-muted hover:text-text hover:bg-surface transition-colors cursor-pointer"
        >
          <X size={14} weight="bold" />
        </button>
      )}
    </div>
  );
}
