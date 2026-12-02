import { memo, useCallback, useMemo, useState } from "react";
import { toast } from "./Toast";
import { Copy, Check } from "./icons";
import { trackEvent } from "@/lib/analytics";
import { HeartButton } from "./HeartButton";
import { applyAnimationSpeed } from "./AnimationSpeedSlider";
import { transformGradient } from "@/lib/gradient";
import { lowerCaseHex } from "@/lib/color-format";
import { getAnimationById } from "@/data/animations";
import { usePrefersReducedMotion } from "@/hooks/useMediaQuery";
import { getGradientAverageColor, getBestTextColor } from "@/lib/contrast";
import type {
  GradientPreset,
  UIPreviewMode,
  GradientTypeFilter,
} from "@/types";

// Preload the GradientDetail chunk on hover for instant modal opening
let detailPreloaded = false;
function preloadGradientDetail() {
  if (detailPreloaded) return;
  detailPreloaded = true;
  import("./GradientDetail");
}

interface GradientCardProps {
  gradient: GradientPreset;
  gradientType: GradientTypeFilter;
  previewMode: UIPreviewMode;
  selectedAnimationId: string | null;
  animationSpeed: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onSelect: (gradient: GradientPreset) => void;
}

export const GradientCard = memo(function GradientCard({
  gradient,
  gradientType,
  previewMode,
  selectedAnimationId,
  animationSpeed,
  isFavorite,
  onToggleFavorite,
  onSelect,
}: GradientCardProps) {
  // Transform gradient to the selected type (linear/radial/conic)
  const displayGradient = transformGradient(
    gradient.gradient,
    gradientType,
    135,
  );

  // Get animation and parse its styles
  const selectedAnimation = selectedAnimationId
    ? getAnimationById(selectedAnimationId)
    : undefined;

  /* The wall animates on its own, so it stays still for anyone who has asked
     their system for less motion. */
  const reducedMotion = usePrefersReducedMotion();

  const animationStyle = useMemo((): React.CSSProperties => {
    if (reducedMotion || !selectedAnimation || !selectedAnimation.property) {
      return {};
    }
    const animMatch = selectedAnimation.property.match(
      /animation:\s*([^;]+);?/,
    );
    const animValue = animMatch ? animMatch[1] : undefined;
    const bgSizeMatch = selectedAnimation.property.match(
      /background-size:\s*([^;]+);?/,
    );
    const bgSize = bgSizeMatch ? bgSizeMatch[1] : undefined;

    const baseStyle: React.CSSProperties = {
      ...(bgSize ? { backgroundSize: bgSize } : {}),
      ...(animValue ? { animation: animValue } : {}),
    };

    return applyAnimationSpeed(baseStyle, animationSpeed);
  }, [selectedAnimation, animationSpeed, reducedMotion]);

  const [copied, setCopied] = useState(false);

  const handleQuickCopy = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      navigator.clipboard.writeText(
        `background: ${lowerCaseHex(displayGradient)};`,
      );
      trackEvent("gradient_copied", { format: "css", source: "card" });
      setCopied(true);
      toast.success("CSS copied");
      setTimeout(() => setCopied(false), 1500);
    },
    [displayGradient],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(gradient);
    }
  };

  // Calculate best text color for contrast
  const textColor = useMemo(() => {
    const avgColor = getGradientAverageColor(gradient.colors);
    return getBestTextColor(avgColor);
  }, [gradient.colors]);

  // Render the preview content based on mode
  const renderPreviewContent = () => {
    switch (previewMode) {
      case "button":
        return (
          <div className="flex items-center justify-center h-full">
            <div
              className="px-5 py-2 rounded-md font-medium text-xs"
              style={{
                background: displayGradient,
                color: textColor,
                ...animationStyle,
              }}
            >
              Click me
            </div>
          </div>
        );
      case "text":
        return (
          <div className="flex items-center justify-center h-full">
            <span
              className="text-2xl font-medium"
              style={{
                background: displayGradient,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                ...animationStyle,
              }}
            >
              Gradient
            </span>
          </div>
        );
      case "badge":
        return (
          <div className="flex items-center justify-center h-full gap-2">
            <span
              className="px-3 py-1 rounded-full text-xs font-medium"
              style={{
                background: displayGradient,
                color: textColor,
                ...animationStyle,
              }}
            >
              New
            </span>
            <span
              className="px-3 py-1 rounded-full text-xs font-medium"
              style={{
                background: displayGradient,
                color: textColor,
                ...animationStyle,
              }}
            >
              Featured
            </span>
          </div>
        );
      case "border":
        return (
          <div className="flex items-center justify-center h-full">
            <div
              className="relative rounded-xl p-[3px]"
              style={{ background: displayGradient, ...animationStyle }}
            >
              <div className="bg-card rounded-[3px] px-6 py-3">
                <span className="text-foreground text-xs font-medium">Card</span>
              </div>
            </div>
          </div>
        );
      case "background":
      default:
        return null; // Background mode just uses the container background
    }
  };

  const stops = gradient.colors.map((c) => c.toLowerCase()).join(" ");

  return (
    <article
      data-testid="gradient-card"
      tabIndex={0}
      aria-label={`${gradient.name} gradient - ${gradient.description}`}
      className="swatch aspect-square sm:aspect-[4/3] cursor-pointer"
      onClick={() => onSelect(gradient)}
      onKeyDown={handleKeyDown}
      onMouseEnter={preloadGradientDetail}
      onFocus={preloadGradientDetail}
    >
      <div
        className="absolute inset-0"
        style={
          previewMode === "background"
            ? { background: displayGradient, ...animationStyle }
            : undefined
        }
      >
        {renderPreviewContent()}
      </div>

      <div className="swatch-actions">
        <button
          type="button"
          className="chip-button"
          onClick={handleQuickCopy}
          aria-label="Copy gradient CSS"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        <HeartButton
          isFavorite={isFavorite}
          onToggle={onToggleFavorite}
          ariaLabel={
            isFavorite
              ? `Remove ${gradient.name} from favorites`
              : `Add ${gradient.name} to favorites`
          }
        />
      </div>

      {/* The label: name and stops on a strip of the page surface. */}
      <div className="swatch-label">
        <h2 className="truncate text-xs font-medium leading-tight">
          {gradient.name}
        </h2>
        <p className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
          {stops}
        </p>
      </div>
    </article>
  );
});

// Placeholder swatch for the first frame
export function SkeletonCard() {
  return (
    <div
      data-testid="skeleton-card"
      className="swatch aspect-square sm:aspect-[4/3]"
    />
  );
}
