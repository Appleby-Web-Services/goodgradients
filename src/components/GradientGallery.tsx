import {
  useMemo,
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  useCallback,
} from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { GradientCard, SkeletonCard } from "./GradientCard";
import { Button } from "./ui/button";
import {
  filterGradients,
  getEncodedGradient,
  nearestGradients,
} from "@/lib/gallery";
import { gradients as allGradients } from "@/data/gradients";
import { generateCSV, downloadCSV } from "@/lib/csv-export";
import type { SortOrder } from "@/lib/order";
import type {
  GradientPreset,
  GradientCategory,
  WizardColor,
  GradientTypeFilter,
  UIPreviewMode,
  ColorFormat,
} from "@/types";

interface GradientGalleryProps {
  category: GradientCategory | "All" | "Favorites";
  searchQuery: string;
  colors: WizardColor[];
  tags: string[];
  sort: SortOrder;
  gradientType: GradientTypeFilter;
  previewMode: UIPreviewMode;
  colorFormat: ColorFormat;
  selectedAnimationId: string | null;
  animationSpeed: number;
  favorites: string[]; // Encoded gradient definitions
  onSelectGradient: (gradient: GradientPreset) => void;
  onToggleFavorite: (encodedGradient: string) => void;
  isFavorite: (encodedGradient: string) => boolean;
  onClearFilters: () => void;
}

/* The wall's geometry lives here rather than in responsive classes, because
   the virtualizer has to know the column count and the row height too. Two
   columns on a phone, up to six on a wide monitor. */
const GAP = 4;

function columnsFor(width: number): number {
  if (width < 640) return 2;
  if (width < 960) return 3;
  if (width < 1280) return 4;
  if (width < 1800) return 5;
  return 6;
}

function useColumnCount() {
  const [columns, setColumns] = useState(() =>
    typeof window === "undefined" ? 4 : columnsFor(window.innerWidth),
  );

  useEffect(() => {
    const update = () => setColumns(columnsFor(window.innerWidth));
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return columns;
}

const gridStyle = (columns: number): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  gap: GAP,
});

// Threshold for when to use virtualization (only for large lists)
const VIRTUALIZATION_THRESHOLD = 100;

function DownloadBar({
  gradients,
  isFavorites,
}: {
  gradients: GradientPreset[];
  isFavorites: boolean;
}) {
  const handleDownload = useCallback(() => {
    downloadCSV(
      generateCSV(gradients),
      isFavorites ? "goodgradients-favorites.csv" : "goodgradients-export.csv",
    );
  }, [gradients, isFavorites]);

  if (gradients.length === 0) return null;

  return (
    <div className="flex justify-center py-8">
      <button onClick={handleDownload} className="text-control">
        Download {gradients.length === 1 ? "this one" : `these ${gradients.length}`}{" "}
        as CSV
      </button>
    </div>
  );
}

/*
  Shown when the filters leave nothing. A dead end is no use to anyone, so it
  always offers a way on: the closest names to a search that missed, and a
  random gradient for everything else.
*/
function EmptyState({
  category,
  searchQuery,
  hasFilters,
  columns,
  renderCard,
  onClearFilters,
  onSurprise,
}: {
  category: GradientGalleryProps["category"];
  searchQuery: string;
  hasFilters: boolean;
  columns: number;
  renderCard: (gradient: GradientPreset) => React.ReactNode;
  onClearFilters: () => void;
  onSurprise: () => void;
}) {
  const query = searchQuery.trim();
  const nearest = useMemo(
    () => (category === "Favorites" ? [] : nearestGradients(query, columns)),
    [category, query, columns],
  );

  const [heading, line] =
    category === "Favorites"
      ? [
          "No favorites yet",
          "Hit the heart on a swatch and it lands here. They live in this browser, nowhere else.",
        ]
      : query
        ? [
            `No gradients found for “${query}”`,
            nearest.length > 0
              ? "These are the closest names I have."
              : "Nothing close to that either. I named most of them after food and weather.",
          ]
        : [
            "No gradients found",
            "No single gradient ticks all of those boxes. Drop a filter or two.",
          ];

  return (
    <section aria-label="No results" className="px-2 py-10 sm:px-1.5 sm:py-16">
      <h2 className="text-base font-medium">{heading}</h2>
      <p className="mt-1 max-w-[60ch] text-xs text-muted-foreground">{line}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {hasFilters && category !== "Favorites" && (
          <Button size="sm" onClick={onClearFilters}>
            Reset filters
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={onSurprise}>
          Surprise me
        </Button>
      </div>
      {nearest.length > 0 && (
        <div className="labels-on -mx-2 mt-8 sm:-mx-1.5" style={gridStyle(columns)}>
          {nearest.map(renderCard)}
        </div>
      )}
    </section>
  );
}

export function GradientGallery({
  category,
  searchQuery,
  colors,
  tags,
  sort,
  gradientType,
  previewMode,
  selectedAnimationId,
  animationSpeed,
  favorites,
  onSelectGradient,
  onToggleFavorite,
  isFavorite,
  onClearFilters,
}: GradientGalleryProps) {
  const listRef = useRef<HTMLDivElement>(null);
  /*
    The virtualizer needs the list's distance from the top of the document to
    convert window scroll into list coordinates. Reading listRef during render
    gave it 0 on the first pass, because the node does not exist yet, so every
    virtual row was positioned against the wrong origin until some later
    render happened to correct it. Measuring in a layout effect and holding it
    in state means the value is real before it is ever used, and it is
    remeasured when the window resizes, which is when it actually changes.
  */
  const [scrollMargin, setScrollMargin] = useState(0);
  const [rowHeight, setRowHeight] = useState(240);
  const columns = useColumnCount();
  useLayoutEffect(() => {
    const measure = () => {
      const list = listRef.current;
      setScrollMargin(list?.offsetTop ?? 0);
      /* A row is one swatch tall plus the gap: square on phones, 4:3 above.
         Close enough for the first paint; measureElement corrects it. */
      const width = list?.clientWidth ?? window.innerWidth;
      const tile = (width - GAP * (columns - 1)) / columns;
      setRowHeight(Math.round(tile * (columns === 2 ? 1 : 0.75)) + GAP);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [columns]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hold the placeholder wall for one frame so the first paint is cheap
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setIsHydrated(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const filteredGradients = useMemo(
    () =>
      filterGradients({ category, searchQuery, colors, tags, favorites, sort }),
    [category, searchQuery, colors, tags, favorites, sort],
  );

  // Calculate row count for virtualization
  const rowCount = Math.ceil(filteredGradients.length / columns);
  const useVirtualization = filteredGradients.length > VIRTUALIZATION_THRESHOLD;

  // Window virtualizer for large lists
  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: useCallback(() => rowHeight, [rowHeight]),
    overscan: 5,
    scrollMargin,
    enabled: useVirtualization,
  });

  const renderCard = (gradient: GradientPreset) => {
    const encoded = getEncodedGradient(gradient);
    return (
      <GradientCard
        key={gradient.id}
        gradient={gradient}
        gradientType={gradientType}
        previewMode={previewMode}
        selectedAnimationId={selectedAnimationId}
        animationSpeed={animationSpeed}
        isFavorite={encoded ? isFavorite(encoded) : false}
        onToggleFavorite={() => encoded && onToggleFavorite(encoded)}
        onSelect={onSelectGradient}
      />
    );
  };

  if (!isHydrated) {
    return (
      <section aria-label="Loading gradients">
        <div style={gridStyle(columns)}>
          {Array.from({ length: columns * 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (filteredGradients.length === 0) {
    return (
      <EmptyState
        category={category}
        searchQuery={searchQuery}
        hasFilters={
          colors.length > 0 ||
          tags.length > 0 ||
          searchQuery.length > 0 ||
          category !== "All"
        }
        columns={columns}
        renderCard={renderCard}
        onClearFilters={onClearFilters}
        onSurprise={() => {
          const pick =
            allGradients[Math.floor(Math.random() * allGradients.length)];
          if (pick) onSelectGradient(pick);
        }}
      />
    );
  }

  // For small lists, render without virtualization
  if (!useVirtualization) {
    return (
      <section aria-label="Gradient gallery">
        <div style={gridStyle(columns)}>
          {filteredGradients.map(renderCard)}
        </div>
        <DownloadBar
          gradients={filteredGradients}
          isFavorites={category === "Favorites"}
        />
      </section>
    );
  }

  // Virtualized rendering for large lists
  const virtualItems = virtualizer.getVirtualItems();

  return (
    <section aria-label="Gradient gallery">
      <div ref={listRef}>
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {virtualItems.map((virtualRow) => {
            const startIndex = virtualRow.index * columns;
            const rowGradients = filteredGradients.slice(
              startIndex,
              startIndex + columns,
            );

            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  paddingBottom: GAP,
                  transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
                }}
              >
                <div style={gridStyle(columns)}>
                  {rowGradients.map(renderCard)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <DownloadBar
        gradients={filteredGradients}
        isFavorites={category === "Favorites"}
      />
    </section>
  );
}
