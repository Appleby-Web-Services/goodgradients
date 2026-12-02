import { FilterBar } from "./FilterBar";
import { MobileFilterSheet } from "./MobileFilterSheet";
import { Wordmark } from "./Wordmark";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { gradients } from "@/data/gradients";
import type { SortOrder } from "@/lib/order";
import type {
  WizardColor,
  GradientTypeFilter,
  UIPreviewMode,
  ColorFormat,
} from "@/types";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  // Filters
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

export function Header(props: HeaderProps) {
  const isMobile = useIsMobile();
  const { searchQuery, onSearchChange, colors, tags, showFavoritesOnly } =
    props;

  // Count active filters for mobile badge
  const activeFilterCount =
    colors.length + tags.length + (showFavoritesOnly ? 1 : 0);

  if (isMobile) {
    /* Mobile: one sticky block. Wordmark and the filter button on a row, the
       search under it. The right-hand corner is left clear for the GitHub
       ribbon. */
    return (
      <header className="sticky top-0 z-20 bg-background px-2 pb-2 pt-2.5">
        <div className="flex h-9 items-center gap-1">
          <MobileFilterSheet {...props} activeFilterCount={activeFilterCount} />
          <a href="/" aria-label="Good Gradients, home">
            <Wordmark className="text-[22px]" />
          </a>
        </div>

        {/* Search. Same field as the desktop filter bar; 16px text so iOS
            does not zoom the page when it takes focus. */}
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={`Search ${gradients.length} gradients`}
          aria-label="Search gradients"
          data-testid="mobile-search"
          className="mt-2 h-10 w-full rounded-md bg-muted px-3 text-base text-foreground placeholder:text-muted-foreground"
        />
      </header>
    );
  }

  /* Desktop: a single sticky row. Wordmark, then what you filter by, then
     how it is shown. Wraps to two rows on a narrow window. Right padding
     keeps the controls out from under the GitHub ribbon. */
  return (
    <header className="sticky top-0 z-20 bg-background">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 pl-3 pr-14">
        <a href="/" aria-label="Good Gradients, home">
          <Wordmark className="text-[26px]" />
        </a>
        <FilterBar {...props} />
      </div>
    </header>
  );
}
