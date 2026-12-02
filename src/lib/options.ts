import type { SortOrder } from "./order";
import type { GradientTypeFilter, UIPreviewMode } from "@/types";

/* The option lists the desktop filter bar and the mobile filter sheet share. */

export const GRADIENT_TYPES: { value: GradientTypeFilter; label: string }[] = [
  { value: "linear", label: "Linear" },
  { value: "radial", label: "Radial" },
  { value: "conic", label: "Conic" },
];

export const PREVIEW_MODES: { value: UIPreviewMode; label: string }[] = [
  { value: "background", label: "Background" },
  { value: "button", label: "Button" },
  { value: "badge", label: "Badge" },
  { value: "text", label: "Text" },
  { value: "border", label: "Border" },
];

export const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: "best", label: "Best first" },
  { value: "az", label: "A-Z" },
];
