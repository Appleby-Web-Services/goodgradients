import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { toast } from "./Toast";
import {
  Copy,
  Check,
  Maximize2,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "./icons";
import { ShareMenu } from "./ShareMenu";
import { HeartButton } from "./HeartButton";
import {
  AnimationSpeedSlider,
  applyAnimationSpeed,
} from "./AnimationSpeedSlider";
import { AnimationGrid } from "./AnimationGrid";
import { Choice } from "./Choice";
import { getAnimationById } from "@/data/animations";
import type { Animation, ColorFormat, UIPreviewMode } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Button } from "./ui/button";
import { cn, copyToClipboard } from "@/lib/utils";
import {
  getGradientAverageColor,
  getDiverseTextColors,
  formatContrastRatio,
  getContrastRatio,
  meetsWCAG,
  type ContrastInfo,
} from "@/lib/contrast";
import {
  encodeGradient,
  gradientToCSS,
  getGradientColors,
} from "@/lib/gradient-url";
import type { GradientDefinition, GradientType } from "@/lib/gradient-url";
import {
  convertColor,
  convertGradientColors,
  COLOR_FORMAT_OPTIONS,
} from "@/lib/color-format";
import {
  tailwindGradientClasses,
  tailwindAnimationClasses,
} from "@/lib/tailwind-export";
import { parseAnimationStyle } from "@/lib/animation-style";
import {
  animationPropertyAtSpeed,
  kotlinGradient,
  swiftUIGradient,
} from "@/lib/native-export";
import { GRADIENT_TYPES } from "@/lib/options";
import { useColorSpelling } from "@/hooks/useLocale";
import { trackEvent } from "@/lib/analytics";

const CODE_TABS = ["css", "tailwind", "swift", "kotlin", "ai"] as const;
type CodeTab = (typeof CODE_TABS)[number];

const TAB_LABELS: Record<CodeTab, string> = {
  css: "CSS",
  tailwind: "Tailwind",
  swift: "SwiftUI",
  kotlin: "Kotlin",
  ai: "AI Agent",
};

/* What the gradient is being used as. It changes the preview and the code:
   a button needs padding and a text colour, gradient text needs
   background-clip, and so on. */
type UseAs = "background" | "button" | "badge" | "text";
const USE_AS: { value: UseAs; label: string }[] = [
  { value: "background", label: "Background" },
  { value: "button", label: "Button" },
  { value: "badge", label: "Badge" },
  { value: "text", label: "Text" },
];

interface GradientDetailProps {
  gradientDef: GradientDefinition | null;
  gradientName: string | null;
  encodedGradient: string | null;
  isOpen: boolean;
  onClose: () => void;
  selectedAnimationId: string | null;
  animationSpeed: number;
  isAnimating: boolean;
  isFavorite: boolean;
  colorFormat: ColorFormat;
  previewMode: UIPreviewMode;
  skipAnimation?: boolean;
  onGradientChange: (encoded: string) => void;
  onAnimationChange: (id: string | null) => void;
  onAnimationSpeedChange: (speed: number) => void;
  onToggleAnimating: () => void;
  onToggleFavorite: () => void;
  onColorFormatChange: (format: ColorFormat) => void;
  onPreviewModeChange: (mode: UIPreviewMode) => void;
  onShare: () => string;
  onStep: (step: 1 | -1) => void;
}

export function GradientDetail({
  gradientDef,
  gradientName,
  isOpen,
  onClose,
  selectedAnimationId,
  animationSpeed,
  isAnimating,
  isFavorite,
  colorFormat,
  previewMode,
  skipAnimation,
  onGradientChange,
  onAnimationChange,
  onAnimationSpeedChange,
  onToggleAnimating,
  onToggleFavorite,
  onColorFormatChange,
  onPreviewModeChange,
  onShare,
  onStep,
}: GradientDetailProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  /* Same test the swatch labels use in index.css: no hover means touch. */
  const isTouch = useMediaQuery("(hover: none)");
  const [codeTab, setCodeTab] = useState<CodeTab>("css");
  /* A text colour override belongs to the gradient it was picked against, so
     it is stored with that gradient's colours and ignored for any other. */
  const [customText, setCustomText] = useState<{
    colorsKey: string;
    color: string;
  } | null>(null);

  // Locale-aware spelling
  const spelling = useColorSpelling();

  // Close fullscreen on Escape key
  useEffect(() => {
    if (!isFullscreen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isFullscreen]);

  // Get selected animation
  const selectedAnimation = selectedAnimationId
    ? getAnimationById(selectedAnimationId)
    : undefined;

  // Helper to get animation inline styles (respects isAnimating state and speed)
  const getAnimationStyle = useCallback(
    (animation: Animation | undefined): React.CSSProperties => {
      if (!animation || !isAnimating) {
        return {};
      }
      return applyAnimationSpeed(parseAnimationStyle(animation), animationSpeed);
    },
    [isAnimating, animationSpeed],
  );

  const handleCopy = useCallback(
    async (text: string, id: string) => {
      const success = await copyToClipboard(text);
      if (success) {
        setCopiedId(id);
        toast.success("Copied to clipboard");
        setTimeout(() => setCopiedId(null), 2000);
        /* ids are an export tab name, or `color-N` / `text-N` for a swatch */
        const format = id.startsWith("color-")
          ? "color"
          : id.startsWith("text-")
            ? "text_color"
            : id;
        trackEvent("gradient_copied", {
          format,
          source: "modal",
          color_format: colorFormat,
          animation: selectedAnimationId,
        });
      }
    },
    [colorFormat, selectedAnimationId],
  );

  const handleCodeTabChange = useCallback((tab: CodeTab) => {
    setCodeTab(tab);
    trackEvent("export_format_changed", { format: tab });
  }, []);

  const handleTypeChange = useCallback(
    (type: GradientType) => {
      if (!gradientDef) return;
      const newDef = { ...gradientDef, type };
      onGradientChange(encodeGradient(newDef));
    },
    [gradientDef, onGradientChange],
  );

  const handleAngleChange = useCallback(
    (angle: number) => {
      if (!gradientDef) return;
      const newDef = { ...gradientDef, angle };
      onGradientChange(encodeGradient(newDef));
    },
    [gradientDef, onGradientChange],
  );

  if (!gradientDef) return null;

  const press = isTouch ? "Tap" : "Click";
  const displayGradient = gradientToCSS(gradientDef);
  const colors = getGradientColors(gradientDef);
  const avgColor = getGradientAverageColor(colors);

  const colorsKey = colors.join(",");
  const customTextColor =
    customText?.colorsKey === colorsKey ? customText.color : null;
  const setCustomTextColor = (color: string | null) =>
    setCustomText(color === null ? null : { colorsKey, color });

  // Get best text colors - picks diverse options (one light, one dark)
  const bestTextColors = getDiverseTextColors(avgColor);

  // Active text color - custom override or best recommendation
  const activeTextColor =
    customTextColor || bestTextColors[0]?.color || "#ffffff";

  // Convert gradient to selected color format
  const formattedGradient = convertGradientColors(displayGradient, colorFormat);
  const formattedColors = colors.map((c) => convertColor(c, colorFormat));

  /* The selected animation's declarations at the chosen speed. */
  const animationProperty = selectedAnimation
    ? animationPropertyAtSpeed(selectedAnimation.property, animationSpeed)
    : "";

  // Generate export code based on preview mode
  const generateCSSCode = () => {
    /* One declaration per line, at the speed the preview is playing. */
    const animDecls = animationProperty
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => `${d};`);
    const animProps = animDecls.map((d) => `\n  ${d}`).join("");
    const animPropsFlat = animDecls.map((d) => `\n${d}`).join("");
    const keyframes = selectedAnimation
      ? `${selectedAnimation.keyframes}\n\n`
      : "";

    switch (previewMode) {
      case "button":
        return {
          simple: `background: ${formattedGradient};
color: ${activeTextColor};
border: none;
padding: 0.75rem 1.5rem;
border-radius: 0.5rem;
font-weight: 600;
cursor: pointer;${animPropsFlat}`,
          full: `${keyframes}.button.gradient {
  background: ${formattedGradient};
  color: ${activeTextColor};
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  font-weight: 600;
  cursor: pointer;${animProps}
}

.button.gradient:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}`,
        };

      case "badge":
        return {
          simple: `display: inline-block;
background: ${formattedGradient};
color: ${activeTextColor};
padding: 0.25rem 0.75rem;
border-radius: 9999px;
font-size: 0.875rem;
font-weight: 500;${animPropsFlat}`,
          full: `${keyframes}.gradient-badge {
  display: inline-block;
  background: ${formattedGradient};
  color: ${activeTextColor};
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;${animProps}
}`,
        };

      case "text":
        return {
          simple: `background: ${formattedGradient};
-webkit-background-clip: text;
-webkit-text-fill-color: transparent;
background-clip: text;${animPropsFlat}`,
          full: `${keyframes}.gradient-text {
  background: ${formattedGradient};
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;${animProps}
}`,
        };

      case "background":
      default:
        return {
          simple: `background: ${formattedGradient};${animPropsFlat}`,
          full: `${keyframes}.gradient-bg {
  background: ${formattedGradient};${animProps}
}`,
        };
    }
  };

  const { simple: cssCode, full: fullCSSCode } = generateCSSCode();

  // Tailwind CSS code - context-aware based on preview mode
  const tailwindCode = (() => {
    const textColor = activeTextColor;
    const textColorClass =
      textColor === "#ffffff"
        ? "text-white"
        : textColor === "#000000"
          ? "text-black"
          : `text-[${textColor}]`;

    /* Gradient classes, plus the selected animation so the tab matches the
       preview. The keyframes cannot be expressed as a class, so they follow
       the markup as a <style> block. */
    const animationClasses = selectedAnimation
      ? tailwindAnimationClasses(animationProperty)
      : "";
    const gradientClasses = [
      tailwindGradientClasses(gradientDef, colorFormat),
      animationClasses,
    ]
      .filter(Boolean)
      .join(" ");
    const keyframes =
      selectedAnimation && animationClasses
        ? `\n\n<style>\n${selectedAnimation.keyframes}\n</style>`
        : "";

    switch (previewMode) {
      case "button":
        return `<button class="${gradientClasses} ${textColorClass} px-6 py-3 rounded-lg font-semibold border-0 cursor-pointer hover:opacity-90 transition-opacity">
  Click me
</button>${keyframes}`;

      case "badge":
        return `<span class="${gradientClasses} ${textColorClass} inline-block px-3 py-1 rounded-full text-sm font-medium">
  New
</span>${keyframes}`;

      case "text":
        return `<h1 class="${gradientClasses} bg-clip-text text-transparent font-bold text-4xl">
  Gradient Text
</h1>${keyframes}`;

      case "background":
      default:
        return `<div class="${gradientClasses}">
  <!-- Your content -->
</div>${keyframes}`;
    }
  })();

  const swiftUICode = swiftUIGradient(gradientDef);
  const kotlinCode = kotlinGradient(gradientDef);

  // AI Agent description
  const aiAgentCode = `A ${gradientDef.type} gradient with the following colors:
${formattedColors.map((c, i) => `- ${c} at ${gradientDef.stops[i]?.position ?? i * 100}%`).join("\n")}
${gradientDef.type === "linear" || gradientDef.type === "conic" ? `Angle: ${gradientDef.angle}°` : "Radiates from center"}
${selectedAnimation ? `Animation: ${selectedAnimation.name} (${selectedAnimation.description.toLowerCase()}), one loop every ${animationSpeed / 1000}s` : ""}`.trim();

  const title = gradientName ?? "Custom Gradient";
  /* "border" is a gallery-only mode; in here it previews as a background. */
  const useAs: UseAs = previewMode === "border" ? "background" : previewMode;
  const animationStyle = getAnimationStyle(selectedAnimation);
  const gradientFill = { background: displayGradient, ...animationStyle };
  const gradientText = { backgroundImage: displayGradient, ...animationStyle };

  const codeByTab: Record<CodeTab, string> = {
    css: selectedAnimation ? fullCSSCode : cssCode,
    tailwind: tailwindCode,
    swift: swiftUICode,
    kotlin: kotlinCode,
    ai: aiAgentCode,
  };
  const code = codeByTab[codeTab];

  /* The gradient as the thing it will be used as. `big` is the fullscreen
     rendering; otherwise it is the modal's preview. The sample wears the
     gradient's own name rather than placeholder copy. */
  const renderSample = (big: boolean) => {
    switch (useAs) {
      case "button":
        return (
          <span
            className={cn(
              "rounded-lg font-medium",
              big ? "px-12 py-6 text-3xl" : "px-6 py-3 text-base",
            )}
            style={{ ...gradientFill, color: activeTextColor }}
          >
            {title}
          </span>
        );
      case "badge":
        return (
          <span
            className={cn(
              "rounded-full font-medium",
              big ? "px-8 py-3 text-2xl" : "px-4 py-1.5 text-sm",
            )}
            style={{ ...gradientFill, color: activeTextColor }}
          >
            {title}
          </span>
        );
      case "text":
        return (
          <span
            className={cn(
              "bg-clip-text text-center font-medium leading-tight text-transparent",
              big ? "text-[clamp(2.5rem,9vw,7rem)]" : "text-4xl sm:text-5xl",
            )}
            style={gradientText}
          >
            {title}
          </span>
        );
      case "background":
      default:
        return null;
    }
  };

  /* Text colours worth offering: up to three that pass AA, and always black
     and white so there is a baseline to compare against. */
  const contrastFor = (color: string, name: string): ContrastInfo => {
    const ratio = getContrastRatio(avgColor, color);
    return {
      color,
      name,
      ratio,
      meetsAA: meetsWCAG(ratio, "AA"),
      meetsAAA: meetsWCAG(ratio, "AAA"),
      meetsAALarge: meetsWCAG(ratio, "AA", true),
    };
  };
  const textColors = bestTextColors.filter((tc) => tc.meetsAA).slice(0, 3);
  if (!textColors.some((c) => c.color === "#000000")) {
    textColors.push(contrastFor("#000000", "Black"));
  }
  if (!textColors.some((c) => c.color === "#ffffff")) {
    textColors.push(contrastFor("#ffffff", "White"));
  }

  // Fullscreen overlay rendered via Portal to ensure it's above Dialog overlay
  // Uses z-[9999] to guarantee it's above all Radix Dialog layers
  // onPointerDown handlers prevent Radix Dialog from detecting "click outside"
  const fullscreenOverlay =
    isFullscreen &&
    isOpen &&
    createPortal(
      <div
        data-testid="fullscreen-overlay"
        className="fixed inset-0 z-[9999] flex animate-fullscreen-fade-in cursor-pointer flex-col items-center justify-center gap-6 bg-background p-6"
        style={{
          pointerEvents: "auto",
          ...(useAs === "background" ? gradientFill : {}),
        }}
        onClick={() => setIsFullscreen(false)}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          data-testid="fullscreen-close"
          onClick={(e) => {
            e.stopPropagation();
            setIsFullscreen(false);
          }}
          className="chip-button absolute right-4 top-4"
          style={{ pointerEvents: "auto" }}
          aria-label="Close fullscreen preview"
        >
          <X className="h-4 w-4" />
        </button>

        {useAs === "background" ? (
          <p
            data-testid="fullscreen-name"
            className="text-center text-[clamp(2.5rem,9vw,7rem)] font-medium leading-none"
            style={{ color: activeTextColor }}
          >
            {title}
          </p>
        ) : (
          renderSample(true)
        )}

        {/* Its own CSS, on a strip of the page surface so it is readable on
            any gradient. Click it to copy; click anywhere else to close. */}
        <button
          data-testid="fullscreen-css"
          onClick={(e) => {
            e.stopPropagation();
            /* Animated, the declarations need their keyframes to work. */
            handleCopy(selectedAnimation ? fullCSSCode : cssCode, "css");
          }}
          className="max-w-[min(92vw,70ch)] rounded-md bg-background px-3 py-2 text-left text-xs leading-relaxed text-foreground"
          aria-label="Copy this gradient's CSS"
        >
          <code className="break-words">{cssCode}</code>
        </button>

        <p className="absolute bottom-4 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md bg-background px-2 py-1 text-center text-[11px] text-muted-foreground">
          {press} the code to copy it. {press} anywhere else to close.
        </p>
      </div>,
      document.body,
    );

  return (
    <>
      {fullscreenOverlay}

      {/* Main dialog */}
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          className="content-start"
          hideCloseButton
          skipAnimation={skipAnimation}
          /* Escape leaves the fullscreen preview first, then the modal. */
          onEscapeKeyDown={(e) => {
            if (isFullscreen) e.preventDefault();
          }}
        >
          {/* The gradient gets the top third of the modal to itself. */}
          <div
            data-testid="detail-preview"
            className={cn(
              "relative flex h-[30vh] min-h-[180px] items-center justify-center overflow-hidden sm:h-[32vh]",
              useAs !== "background" && "bg-background",
            )}
            style={useAs === "background" ? gradientFill : undefined}
          >
            {renderSample(false)}
            <div className="absolute right-3 top-3 flex gap-1">
              <button
                className="chip-button"
                onClick={() => setIsFullscreen(true)}
                aria-label={`View ${useAs} in fullscreen`}
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <ShareMenu
                getShareUrl={onShare}
                gradientName={gradientName ?? `${gradientDef.type} gradient`}
              />
              <HeartButton isFavorite={isFavorite} onToggle={onToggleFavorite} />
              <button
                className="chip-button"
                onClick={onClose}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_330px]">
            {/* Main column: name, code, animation */}
            <div className="min-w-0 space-y-6 p-4 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <DialogTitle className="min-w-0 truncate text-2xl leading-tight">
                    {title}
                  </DialogTitle>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => onStep(-1)}
                      aria-label="Previous gradient"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => onStep(1)}
                      aria-label="Next gradient"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <DialogDescription className="sr-only">
                  Preview this gradient, adjust its settings and copy the code.
                </DialogDescription>
                {/* Its stops, paint-chip style: click one to copy it */}
                <div
                  role="group"
                  aria-label={`${spelling.Colors}, ${press.toLowerCase()} to copy`}
                  className="mt-3 flex flex-wrap gap-1.5"
                >
                  {colors.map((color, i) => {
                    const formattedColor = convertColor(color, colorFormat);
                    return (
                      <button
                        key={i}
                        onClick={() => handleCopy(formattedColor, `color-${i}`)}
                        title={`Copy ${formattedColor}`}
                        className="flex h-7 items-center gap-1.5 rounded-md bg-muted pl-1.5 pr-2 text-[11px] hover:bg-border"
                      >
                        <span
                          className="h-4 w-4 rounded-sm"
                          style={{ background: color }}
                        />
                        {formattedColor}
                        {copiedId === `color-${i}` && (
                          <Check className="h-3 w-3" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Code, with the copy button on it */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="segmented max-w-full overflow-x-auto">
                    {CODE_TABS.map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        aria-pressed={codeTab === tab}
                        onClick={() => handleCodeTabChange(tab)}
                        className="shrink-0"
                      >
                        {TAB_LABELS[tab]}
                      </button>
                    ))}
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        className="text-control"
                        aria-label={`${spelling.Color} format`}
                      >
                        {COLOR_FORMAT_OPTIONS.find(
                          (f) => f.value === colorFormat,
                        )?.label ?? "HEX"}
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-28 p-1" align="end">
                      {COLOR_FORMAT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => onColorFormatChange(opt.value)}
                          aria-pressed={colorFormat === opt.value}
                          className="menu-item"
                        >
                          <span className="flex-1">{opt.label}</span>
                          {colorFormat === opt.value && (
                            <Check className="h-3 w-3" />
                          )}
                        </button>
                      ))}
                    </PopoverContent>
                  </Popover>
                </div>
                {/* The button has its own row under the code. Sitting on top
                    of the code, it covered the last lines as they scrolled. */}
                <div className="rounded-lg bg-muted" data-testid="code-block">
                  <pre
                    tabIndex={0}
                    data-testid="code-output"
                    aria-label={`${TAB_LABELS[codeTab]} code`}
                    className="max-h-44 min-h-20 overflow-auto whitespace-pre-wrap break-words p-3 text-xs leading-relaxed text-foreground"
                  >
                    {code}
                  </pre>
                  <div className="flex justify-end border-t border-border px-2.5 py-2">
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => handleCopy(code, codeTab)}
                      aria-label="Copy code"
                    >
                      {copiedId === codeTab ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>Copy Code</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Animation: on show by default, it is the point of the site */}
              <section aria-labelledby="animate-heading">
                <h3 id="animate-heading" className="text-sm">
                  Animate
                </h3>
                <p className="mb-2.5 mt-0.5 text-[11px] text-muted-foreground">
                  {selectedAnimation
                    ? `${selectedAnimation.description}. The keyframes are in the code above.`
                    : "Pick one and the code above gains the keyframes."}
                </p>
                <AnimationGrid
                  selectedAnimationId={selectedAnimationId}
                  animationSpeed={animationSpeed}
                  previewGradient={displayGradient}
                  onSelect={(id) => {
                    onAnimationChange(id);
                    if (id && !isAnimating) onToggleAnimating();
                  }}
                  className="grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5"
                />
                {selectedAnimationId && (
                  <AnimationSpeedSlider
                    className="mt-3"
                    speed={animationSpeed}
                    onChange={onAnimationSpeedChange}
                  />
                )}
              </section>
            </div>

            {/* Aside: what it is used as, its shape, its stops, text on it */}
            <aside className="space-y-6 border-t border-border p-4 sm:p-6 lg:border-l lg:border-t-0">
              <Choice
                label="Use it as"
                options={USE_AS}
                value={useAs}
                onChange={onPreviewModeChange}
              />

              <div role="group" aria-label="Gradient settings">
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="group-label">Gradient settings</div>
                  {(gradientDef.type !== "linear" ||
                    gradientDef.angle !== 135) && (
                    <button
                      className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      onClick={() =>
                        onGradientChange(
                          encodeGradient({
                            ...gradientDef,
                            type: "linear",
                            angle: 135,
                          }),
                        )
                      }
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="segmented">
                  {GRADIENT_TYPES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={gradientDef.type === opt.value}
                      onClick={() => handleTypeChange(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {gradientDef.type !== "radial" && (
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max="360"
                      value={gradientDef.angle}
                      onChange={(e) => handleAngleChange(Number(e.target.value))}
                      aria-label="Gradient angle"
                      className="slider flex-1"
                    />
                    <span className="w-10 text-right text-xs">
                      {gradientDef.angle}°
                    </span>
                  </div>
                )}
              </div>

              <div>
                <div className="group-label mb-1.5">
                  Text colors & accessibility
                </div>
                <ul className="space-y-1">
                  {textColors.map((tc, i) => (
                    <li key={tc.color}>
                      <button
                        onClick={() => {
                          setCustomTextColor(tc.color);
                          handleCopy(tc.color, `text-${i}`);
                        }}
                        aria-pressed={activeTextColor === tc.color}
                        title={`${tc.name}, ${formatContrastRatio(tc.ratio)} against this gradient. ${press} to use and copy.`}
                        className={cn(
                          "flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-xs",
                          activeTextColor === tc.color
                            ? "bg-muted"
                            : "hover:bg-muted",
                        )}
                      >
                        {/* The pairing, shown as colour on colour rather than
                            as sample text: a failing pair set as real text
                            would itself be a contrast failure on this page. */}
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-sm"
                          style={{ background: avgColor }}
                          aria-hidden="true"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: tc.color }}
                          />
                        </span>
                        <span className="flex-1 text-left">{tc.color}</span>
                        <span className="text-muted-foreground">
                          {formatContrastRatio(tc.ratio)}
                        </span>
                        <span
                          className={cn(
                            "w-9 text-right",
                            !tc.meetsAA && "text-muted-foreground",
                          )}
                        >
                          {tc.meetsAAA ? "AAA" : tc.meetsAA ? "AA" : "fails"}
                        </span>
                        {copiedId === `text-${i}` && (
                          <Check className="h-3 w-3" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                {/* Custom color picker */}
                <div className="mt-2 flex h-8 items-center gap-2 rounded-md bg-muted px-1.5">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-f]{6}$/i.test(activeTextColor)
                        ? activeTextColor
                        : (bestTextColors[0]?.color ?? "#ffffff")
                    }
                    onChange={(e) => setCustomTextColor(e.target.value)}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0"
                    aria-label="Pick a custom text color"
                  />
                  <input
                    type="text"
                    value={customTextColor || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") {
                        setCustomTextColor(null);
                      } else if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                        setCustomTextColor(val);
                      }
                    }}
                    placeholder="or your own hex"
                    aria-label="Custom text color hex"
                    className="min-w-0 flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground"
                  />
                  {customTextColor && (
                    <button
                      onClick={() => setCustomTextColor(null)}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label="Reset to recommended text color"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
