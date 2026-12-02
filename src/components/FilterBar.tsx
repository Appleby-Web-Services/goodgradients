import { useEffect, useRef } from "react";
import { X, ChevronDown, Check, Heart } from "./icons";
import { useColorSpelling } from "@/hooks/useLocale";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { AnimationPicker } from "./AnimationPicker";
import { HueDots } from "./HueDots";
import { Choice } from "./Choice";
import {
  GRADIENT_TYPES,
  PREVIEW_MODES,
  SORT_OPTIONS,
} from "@/lib/options";
import { COLOR_FORMAT_OPTIONS } from "@/lib/color-format";
import { allTags, gradients } from "@/data/gradients";
import type { SortOrder } from "@/lib/order";
import type {
  WizardColor,
  GradientTypeFilter,
  UIPreviewMode,
  ColorFormat,
} from "@/types";

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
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
  hasActiveFilters: boolean;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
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
  hasActiveFilters,
}: FilterBarProps) {
  const spelling = useColorSpelling();
  const searchRef = useRef<HTMLInputElement>(null);

  /*
    "/" jumps to search, the convention the gallery has always advertised.
    Ignored while the caret is already in a field, so typing a slash into a
    search or a colour value does not get stolen.
  */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      const tag = el?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        (el as HTMLElement | null)?.isContentEditable
      )
        return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const displayIsDefault =
    previewMode === "background" &&
    gradientType === "linear" &&
    colorFormat === "hex";

  return (
    <>
      {/* Find: search, hue, tags, favorites */}
      <div className="order-3 flex basis-full flex-wrap items-center gap-x-4 gap-y-2 lg:order-none lg:flex-1 lg:basis-auto">
        <input
          ref={searchRef}
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={`Search ${gradients.length} gradients`}
          aria-label="Search gradients"
          className="h-8 w-52 rounded-md bg-muted px-2.5 text-xs text-foreground placeholder:text-muted-foreground"
        />

        <HueDots colors={colors} onToggleColor={onToggleColor} />

        <div className="flex items-center">
          <Popover>
            <PopoverTrigger asChild>
              <button
                className="text-control"
                data-on={tags.length > 0}
                aria-label="Filter by tags"
              >
                {tags.length === 0
                  ? "Tags"
                  : tags.length <= 2
                    ? tags.join(", ")
                    : `${tags.length} tags`}
                <ChevronDown className="h-3 w-3" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              className="max-h-72 w-44 overflow-y-auto p-1"
              align="start"
            >
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => onToggleTag(tag)}
                  aria-pressed={tags.includes(tag)}
                  className="menu-item"
                >
                  <span className="flex-1 capitalize">{tag}</span>
                  {tags.includes(tag) && <Check className="h-3.5 w-3.5" />}
                </button>
              ))}
            </PopoverContent>
          </Popover>

          <button
            onClick={onToggleFavorites}
            className="text-control"
            data-on={showFavoritesOnly}
            aria-label={
              showFavoritesOnly ? "Show all gradients" : "Show favorites only"
            }
            aria-pressed={showFavoritesOnly}
          >
            <Heart
              className={
                showFavoritesOnly ? "h-3.5 w-3.5 fill-current" : "h-3.5 w-3.5"
              }
            />
            Favorites
          </button>

          {hasActiveFilters && (
            <button
              onClick={onClearFilters}
              className="text-control"
              aria-label="Clear all filters"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Show: order, display, animation */}
      <div className="ml-auto flex items-center gap-1">
        <div className="segmented mr-2" role="group" aria-label="Sort">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={sort === opt.value}
              onClick={() => onSortChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button
              className="text-control"
              data-on={!displayIsDefault}
              aria-label="Display options"
            >
              Display
              <ChevronDown className="h-3 w-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto space-y-4 p-3" align="end">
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
          </PopoverContent>
        </Popover>

        <AnimationPicker
          selectedAnimationId={selectedAnimationId}
          animationSpeed={animationSpeed}
          onAnimationChange={onAnimationChange}
          onSpeedChange={onAnimationSpeedChange}
        />
      </div>
    </>
  );
}
