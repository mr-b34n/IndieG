import { CircleNotch } from "@phosphor-icons/react";
import { cn } from "@/shared/utils/cn";

export interface SpinnerProps {
  size?: "xs" | "sm" | "md" | "lg" | number;
  className?: string;
  label?: string;
}

const sizeMap: Record<"xs" | "sm" | "md" | "lg", number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 28,
};

/**
 * Shared inline loading spinner using Phosphor CircleNotch.
 */
export function Spinner({
  size = "sm",
  className,
  label = "Loading",
}: SpinnerProps) {
  const pixelSize = typeof size === "number" ? size : sizeMap[size];

  return (
    <CircleNotch
      size={pixelSize}
      weight="bold"
      className={cn("animate-spin inline-block shrink-0", className)}
      aria-label={label}
      role="status"
    />
  );
}
