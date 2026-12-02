import { useState, useCallback } from "react";
import { Heart } from "./icons";
import { cn } from "@/lib/utils";

interface HeartButtonProps {
  isFavorite: boolean;
  onToggle: () => void;
  className?: string;
  ariaLabel?: string;
}

/* A saved gradient gets a filled heart in ink. There is no red: the gradients
   are the only colour on the page. */
export function HeartButton({
  isFavorite,
  onToggle,
  className,
  ariaLabel,
}: HeartButtonProps) {
  const [isAnimating, setIsAnimating] = useState(false);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      // Only animate when adding to favorites (not when removing)
      if (!isFavorite) {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 400); // Match animation duration
      }
      onToggle();
    },
    [isFavorite, onToggle],
  );

  return (
    <button
      type="button"
      className={cn("chip-button", className)}
      data-on={isFavorite}
      onClick={handleClick}
      aria-pressed={isFavorite}
      aria-label={
        ariaLabel ?? (isFavorite ? "Remove from favorites" : "Add to favorites")
      }
    >
      <Heart
        className={cn(
          "h-4 w-4",
          isFavorite && "fill-current",
          isAnimating && "heart-animate",
        )}
      />
    </button>
  );
}
