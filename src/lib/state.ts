import type {
  AppState,
  GradientCategory,
  WizardColor,
  GradientTypeFilter,
  ColorFormat,
  UIPreviewMode,
} from "@/types";
import {
  decodeGradient,
  decodeGradientFromParams,
  encodeGradient,
  encodeGradientToParams,
} from "./gradient-url";
import { SORT_ORDERS, type SortOrder } from "./order";
import { getAnimationById } from "@/data/animations";
import { allTags, categories } from "@/data/gradients";

const DEFAULT_STATE: AppState = {
  view: "gallery",
  selectedGradient: null,
  selectedAnimationId: null,
  category: "All",
  searchQuery: "",
  colors: [],
  tags: [],
  gradientType: "linear",
  sort: "best",
  isAnimating: true,
  previewMode: "background",
  colorFormat: "hex",
  animationSpeed: 3000,
};

// Valid values for validation
const VALID_COLORS: WizardColor[] = [
  "Purple",
  "Blue",
  "Green",
  "Pink",
  "Orange",
  "Teal",
  "Neutral",
  "Multi",
];
const VALID_CATEGORIES: (GradientCategory | "All" | "Favorites")[] = [
  "All",
  "Favorites",
  ...categories,
];
const VALID_GRADIENT_TYPES: GradientTypeFilter[] = [
  "linear",
  "radial",
  "conic",
];
const VALID_COLOR_FORMATS: ColorFormat[] = [
  "hex",
  "rgb",
  "rgba",
  "hsl",
  "hsla",
];
const VALID_PREVIEW_MODES: UIPreviewMode[] = [
  "background",
  "button",
  "badge",
  "text",
  "border",
];

/**
 * Parse URL search params into app state
 * Supports both new format (?g=color1-color2&type=linear&angle=135)
 * and legacy format (?g=linear,135,color1:0,color2:100)
 */
export function parseURLState(
  searchParams: URLSearchParams,
): Partial<AppState> {
  const state: Partial<AppState> = {};

  // Parse gradient from URL params (supports both new and legacy formats)
  const gradientDef = decodeGradientFromParams(searchParams);
  if (gradientDef) {
    // Convert to internal storage format
    state.selectedGradient = encodeGradient(gradientDef);
    state.view = "detail";
  }

  // Animation
  const animation = searchParams.get("a");
  if (animation && getAnimationById(animation)) {
    state.selectedAnimationId = animation;
  }

  // Category
  /* Category and tags are matched against the real lists, ignoring case. A
     value that is not in them (a typo, a tag since renamed) is dropped: kept,
     it would filter the gallery down to "No gradients found". */
  const category = searchParams.get("c");
  if (category) {
    const match = VALID_CATEGORIES.find(
      (valid) => valid.toLowerCase() === category.toLowerCase(),
    );
    if (match) state.category = match;
  }

  // Search query
  const query = searchParams.get("q");
  if (query) state.searchQuery = query;

  // Parse colors filter (comma-separated, case-insensitive)
  const colorsParam = searchParams.get("colors");
  if (colorsParam) {
    const colorList = colorsParam
      .split(",")
      .map((c) => {
        // Case-insensitive match against valid colors
        const match = VALID_COLORS.find(
          (valid) => valid.toLowerCase() === c.toLowerCase(),
        );
        return match;
      })
      .filter((c): c is WizardColor => c !== undefined);
    if (colorList.length > 0) {
      state.colors = colorList;
    }
  }

  // Parse tags filter (comma-separated)
  const tagsParam = searchParams.get("tags");
  if (tagsParam) {
    const tagList = [
      ...new Set(
        tagsParam
          .split(",")
          .map((t) =>
            allTags.find((valid) => valid.toLowerCase() === t.toLowerCase()),
          )
          .filter((t): t is string => t !== undefined),
      ),
    ];
    if (tagList.length > 0) {
      state.tags = tagList;
    }
  }

  // Parse gradient type filter (for preview, not the selected gradient's type)
  const typeFilter = searchParams.get("t");
  if (
    typeFilter &&
    VALID_GRADIENT_TYPES.includes(typeFilter as GradientTypeFilter)
  ) {
    state.gradientType = typeFilter as GradientTypeFilter;
  }

  // Gallery order
  const sort = searchParams.get("s");
  if (sort && SORT_ORDERS.includes(sort as SortOrder)) {
    state.sort = sort as SortOrder;
  }

  // Parse color format
  const colorFormat = searchParams.get("cf");
  if (colorFormat && VALID_COLOR_FORMATS.includes(colorFormat as ColorFormat)) {
    state.colorFormat = colorFormat as ColorFormat;
  }

  // Parse preview mode
  const previewMode = searchParams.get("pm");
  if (
    previewMode &&
    VALID_PREVIEW_MODES.includes(previewMode as UIPreviewMode)
  ) {
    state.previewMode = previewMode as UIPreviewMode;
  }

  return state;
}

/**
 * Serialize app state to URL search params
 * Uses the new clean URL format: ?g=color1-color2&type=radial&angle=90
 */
export function serializeStateToURL(state: Partial<AppState>): URLSearchParams {
  const params = new URLSearchParams();

  // Serialize gradient to clean URL params
  if (state.selectedGradient) {
    const gradientDef = decodeGradient(state.selectedGradient);
    if (gradientDef) {
      const gradientParams = encodeGradientToParams(gradientDef);
      // Add each gradient param
      for (const [key, value] of Object.entries(gradientParams)) {
        params.set(key, value);
      }
    }
  }

  // Animation
  if (state.selectedAnimationId) params.set("a", state.selectedAnimationId);

  // Category
  if (state.category && state.category !== "All")
    params.set("c", state.category);

  // Search query
  if (state.searchQuery) params.set("q", state.searchQuery);

  // Colors filter
  if (state.colors && state.colors.length > 0)
    params.set("colors", state.colors.map((c) => c.toLowerCase()).join(","));

  // Tags filter
  if (state.tags && state.tags.length > 0)
    params.set("tags", state.tags.join(","));

  // Gradient type filter (for preview)
  if (state.gradientType && state.gradientType !== "linear")
    params.set("t", state.gradientType);

  // Gallery order
  if (state.sort && state.sort !== "best") params.set("s", state.sort);

  // Color format
  if (state.colorFormat && state.colorFormat !== "hex")
    params.set("cf", state.colorFormat);

  // Preview mode
  if (state.previewMode && state.previewMode !== "background")
    params.set("pm", state.previewMode);

  return params;
}

/**
 * Get the full URL for sharing
 */
export function getShareableURL(state: Partial<AppState>): string {
  const params = serializeStateToURL(state);
  const baseURL = window.location.origin + window.location.pathname;
  const queryString = params.toString();
  return queryString ? `${baseURL}?${queryString}` : baseURL;
}

/**
 * Build the address-bar URL for a state.
 *
 * Campaign parameters (utm_*) are not app state, but they have to outlive the
 * rewrite: the first URL sync runs ~150ms after load, while the analytics
 * client is loaded lazily after idle and reads attribution from the URL it
 * finds then. Dropping them here meant every campaign visit was recorded as
 * direct traffic. They are carried over from the current URL untouched, and
 * deliberately not added to share links (see getShareableURL).
 */
export function buildURL(
  state: Partial<AppState>,
  current: Pick<Location, "pathname" | "search"> = window.location,
): string {
  const params = serializeStateToURL(state);
  new URLSearchParams(current.search).forEach((value, key) => {
    if (key.startsWith("utm_")) params.append(key, value);
  });
  const queryString = params.toString();
  return queryString ? `${current.pathname}?${queryString}` : current.pathname;
}

/**
 * Update URL without triggering navigation (replaceState)
 */
export function updateURL(state: Partial<AppState>): void {
  /* Keep the entry's own state object: it records whether this entry was
     pushed for an open gradient (see pushURL). */
  window.history.replaceState(window.history.state, "", buildURL(state));
}

/**
 * Push a history entry for a gradient that was just opened from the gallery.
 * The entry is marked, so closing the gradient can tell "there is a gallery
 * entry right under this one" (go back to it) from "this page was loaded on
 * a shared link" (nothing of ours underneath).
 */
export function pushURL(state: Partial<AppState>): void {
  window.history.pushState({ [OPENED_HERE]: true }, "", buildURL(state));
}

const OPENED_HERE = "ggOpenedHere";

/** True when the current history entry was pushed by opening a gradient. */
export function isPushedGradientEntry(
  historyState: unknown = window.history.state,
): boolean {
  return (
    typeof historyState === "object" &&
    historyState !== null &&
    (historyState as Record<string, unknown>)[OPENED_HERE] === true
  );
}

/**
 * Get initial state from URL + defaults
 */
export function getInitialState(): AppState {
  const urlState = parseURLState(new URLSearchParams(window.location.search));
  return { ...DEFAULT_STATE, ...urlState };
}

/**
 * Create a minimal state for URL sharing (only non-default values)
 */
export function getMinimalShareState(state: AppState): Partial<AppState> {
  const minimal: Partial<AppState> = {};

  // Core selection
  if (state.selectedGradient) minimal.selectedGradient = state.selectedGradient;
  if (state.selectedAnimationId)
    minimal.selectedAnimationId = state.selectedAnimationId;

  // Category filter
  if (state.category && state.category !== "All")
    minimal.category = state.category;

  // Search query
  if (state.searchQuery) minimal.searchQuery = state.searchQuery;

  // Color filter
  if (state.colors && state.colors.length > 0) minimal.colors = state.colors;

  // Tags filter
  if (state.tags && state.tags.length > 0) minimal.tags = state.tags;

  // Gradient type filter (only if not default)
  if (state.gradientType && state.gradientType !== "linear")
    minimal.gradientType = state.gradientType;

  if (state.sort && state.sort !== "best") minimal.sort = state.sort;

  // Color format (only if not default)
  if (state.colorFormat && state.colorFormat !== "hex")
    minimal.colorFormat = state.colorFormat;

  // Preview mode (only if not default)
  if (state.previewMode && state.previewMode !== "background")
    minimal.previewMode = state.previewMode;

  return minimal;
}
