import { SlidersHorizontal, Check, Heart } from "./icons";
import { Button } from "./ui/button";
import { useColorSpelling } from "@/hooks/useLocale";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetTrigger,
} from "./ui/sheet";
import { AnimationSpeedSlider } from "./AnimationSpeedSlider";
import { AnimationGrid } from "./AnimationGrid";
import { Choice } from "./Choice";
import { cn } from "@/lib/utils";
import { COLOR_OPTIONS } from "@/lib/wizard";
import { COLOR_FORMAT_OPTIONS } from "@/lib/color-format";
import { GRADIENT_TYPES, PREVIEW_MODES, SORT_OPTIONS } from "@/lib/options";
import { allTags } from "@/data/gradients";
import type { SortOrder } from "@/lib/order";
import type {
  WizardColor,
  GradientTypeFilter,
  UIPreviewMode,
  ColorFormat,
} from "@/types";

// Priority tags for mobile - most useful/common ones
const MOBILE_PRIORITY_TAGS = [
  "elegant",
  "modern",
  "bold",
  "soft",
  "vibrant",
  "professional",
  "nature",
  "tech",
  "calm",
  "dark",
  "warm",
  "cool",
  "minimal",
  "luxury",
  "creative",
];

const getMobileFilteredTags = (): string[] => {
  // Show priority tags that exist in the actual tag list
  return MOBILE_PRIORITY_TAGS.filter((t) => allTags.includes(t));
};

interface MobileFilterSheetProps {
  colors: WizardColor[];
  tags: string[];
  sort: SortOrder;
  gradientType: GradientTypeFilter;
  previewMode: UIPreviewMode;
  colorFormat: ColorFormat;
  selectedAnimationId: string | null;
  animationSpeed: number;
  showFavoritesOnly: boolean;
  onToggleColor: (color: WizardColor) => void;
  onToggleTag: (tag: string) => void;
  onSortChange: (sort: SortOrder) => void;
  onGradientTypeChange: (type: GradientTypeFilter) => void;
  onPreviewModeChange: (mode: UIPreviewMode) => void;
  onColorFormatChange: (format: ColorFormat) => void;
  onAnimationChange: (id: string | null) => void;
  onAnimationSpeedChange: (speed: number) => void;
  onToggleFavorites: () => void;
  onClearFilters: () => void;
  activeFilterCount: number;
}

/* A toggle the size of a thumb: solid ink when on. */
function Chip({
  selected,
  onClick,
  children,
  ariaLabel,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={selected}
      className={cn(
        "flex h-9 items-center gap-2 rounded-md px-3 text-xs",
        selected
          ? "bg-foreground font-medium text-background"
          : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function MobileFilterSheet({
  colors,
  tags,
  sort,
  gradientType,
  previewMode,
  colorFormat,
  selectedAnimationId,
  animationSpeed,
  showFavoritesOnly,
  onToggleColor,
  onToggleTag,
  onSortChange,
  onGradientTypeChange,
  onPreviewModeChange,
  onColorFormatChange,
  onAnimationChange,
  onAnimationSpeedChange,
  onToggleFavorites,
  onClearFilters,
  activeFilterCount,
}: MobileFilterSheetProps) {
  const spelling = useColorSpelling();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative -ml-1 text-foreground"
          aria-label="Open filters"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {activeFilterCount > 0 && (
            <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-sm bg-foreground px-1 text-[10px] font-medium text-background">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription className="sr-only">
            Filter the gallery and choose how gradients are displayed.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-4">
          <div role="group" aria-label={`Filter by ${spelling.color}`}>
            <div className="group-label mb-1.5">
              {spelling.Color}. Pick more than one to narrow it down.
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_OPTIONS.map((opt) => (
                <Chip
                  key={opt.value}
                  selected={colors.includes(opt.value)}
                  onClick={() => onToggleColor(opt.value)}
                  ariaLabel={`${opt.label} color`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ background: opt.previewGradient }}
                  />
                  {opt.label}
                </Chip>
              ))}
            </div>
          </div>

          <div role="group" aria-label="Filter by tags">
            <div className="group-label mb-1.5">Tags</div>
            <div className="flex flex-wrap gap-1.5">
              {getMobileFilteredTags().map((tag) => (
                <Chip
                  key={tag}
                  selected={tags.includes(tag)}
                  onClick={() => onToggleTag(tag)}
                  ariaLabel={`${tag} tag`}
                  className="capitalize"
                >
                  {tag}
                  {tags.includes(tag) && <Check className="h-3 w-3" />}
                </Chip>
              ))}
            </div>
          </div>

          <Chip
            selected={showFavoritesOnly}
            onClick={onToggleFavorites}
            className="w-full justify-center"
          >
            <Heart
              className={cn("h-4 w-4", showFavoritesOnly && "fill-current")}
            />
            {showFavoritesOnly ? "Showing favorites only" : "Show favorites only"}
          </Chip>

          <Choice
            label="Order"
            options={SORT_OPTIONS}
            value={sort}
            onChange={onSortChange}
          />
          <Choice
            label="Show each gradient as"
            options={PREVIEW_MODES}
            value={previewMode}
            onChange={onPreviewModeChange}
          />
          <Choice
            label="Gradient type"
            options={GRADIENT_TYPES}
            value={gradientType}
            onChange={onGradientTypeChange}
          />
          <Choice
            label={`${spelling.Color} format`}
            options={COLOR_FORMAT_OPTIONS}
            value={colorFormat}
            onChange={onColorFormatChange}
          />

          <div>
            <div className="group-label mb-1.5">Animate every swatch</div>
            <AnimationGrid
              selectedAnimationId={selectedAnimationId}
              animationSpeed={animationSpeed}
              onSelect={onAnimationChange}
              className="grid-cols-3"
            />
            {selectedAnimationId && (
              <AnimationSpeedSlider
                className="mt-3"
                speed={animationSpeed}
                onChange={onAnimationSpeedChange}
              />
            )}
          </div>
        </div>

        <SheetFooter className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={onClearFilters}>
            Clear all
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
