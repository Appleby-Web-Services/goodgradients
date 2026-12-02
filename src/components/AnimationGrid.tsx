import { usePrefersReducedMotion } from "@/hooks/useMediaQuery";
import { applyAnimationSpeed } from "./AnimationSpeedSlider";
import { cn } from "@/lib/utils";
import { animations } from "@/data/animations";
import { parseAnimationStyle } from "@/lib/animation-style";

/* Black to white by default, so the motion is what you see rather than the
   colours. The modal passes the open gradient instead. */
const PREVIEW_GRADIENT = "linear-gradient(135deg, #000 0%, #fff 100%)";

interface AnimationGridProps {
  selectedAnimationId: string | null;
  animationSpeed: number;
  onSelect: (id: string | null) => void;
  previewGradient?: string;
  className?: string;
}

/**
 * The animation presets as a grid of live previews. One component for the
 * three places they are offered: the filter bar, the mobile filter sheet and
 * the gradient modal.
 */
export function AnimationGrid({
  selectedAnimationId,
  animationSpeed,
  onSelect,
  previewGradient = PREVIEW_GRADIENT,
  className,
}: AnimationGridProps) {
  const reducedMotion = usePrefersReducedMotion();
  return (
    <div
      role="group"
      aria-label="Select animation"
      className={cn("grid gap-1.5", className)}
    >
      {animations.map((anim) => {
        const isNone = anim.id === "none";
        const isSelected = isNone
          ? !selectedAnimationId
          : selectedAnimationId === anim.id;
        const style =
          isNone || reducedMotion
            ? {}
            : applyAnimationSpeed(parseAnimationStyle(anim), animationSpeed);

        return (
          <button
            key={anim.id}
            type="button"
            aria-pressed={isSelected}
            title={anim.description}
            onClick={() => onSelect(isNone ? null : anim.id)}
            className={cn(
              "overflow-hidden rounded-md border text-left",
              isSelected
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground",
            )}
          >
            <div
              className="h-9"
              style={{ background: previewGradient, ...style }}
            />
            <div className="truncate px-1.5 py-1 text-[11px] font-medium">
              {isNone ? "None" : anim.name}
            </div>
          </button>
        );
      })}
    </div>
  );
}
