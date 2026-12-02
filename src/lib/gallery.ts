import { gradients } from "@/data/gradients";
import type { GradientCategory, GradientPreset, WizardColor } from "@/types";
import {
  encodeGradient,
  parseGradientCSS,
  type GradientDefinition,
} from "./gradient-url";
import { filterGradientsByColors } from "./wizard";
import { sortGradients, type SortOrder } from "./order";

/**
 * Identity of a gradient's colours, ignoring type and angle. Two definitions
 * with the same signature are the same preset viewed with different settings.
 */
export function stopsSignature(def: GradientDefinition): string {
  return def.stops
    .map((s) => `${s.color.toLowerCase()}:${s.position}`)
    .join(",");
}

// Parsed once at module load; the preset list is static.
const encodedById = new Map<string, string>();
const signatureById = new Map<string, string>();
const nameBySignature = new Map<string, string>();
const presetById = new Map<string, GradientPreset>();
gradients.forEach((g) => {
  presetById.set(g.id, g);
  const def = parseGradientCSS(g.gradient);
  if (!def) return;
  const signature = stopsSignature(def);
  encodedById.set(g.id, encodeGradient(def));
  signatureById.set(g.id, signature);
  nameBySignature.set(signature, g.name);
});

export function getEncodedGradient(preset: GradientPreset): string | null {
  return encodedById.get(preset.id) ?? null;
}

/**
 * Name to show for a gradient definition.
 *
 * Matching is on colour stops, not the full encoding, so changing the type or
 * angle of a preset does not turn it into an anonymous "Custom Gradient".
 * Several presets share the same stops; `preferredPresetId` (the card the
 * user actually opened) wins when it matches, so the title is the name that
 * was clicked.
 */
export function getGradientName(
  def: GradientDefinition,
  preferredPresetId?: string | null,
): string | null {
  const signature = stopsSignature(def);
  if (preferredPresetId && signatureById.get(preferredPresetId) === signature) {
    return presetById.get(preferredPresetId)?.name ?? null;
  }
  return nameBySignature.get(signature) ?? null;
}

export interface GalleryFilters {
  category: GradientCategory | "All" | "Favorites";
  searchQuery: string;
  colors: WizardColor[];
  tags: string[];
  favorites: string[]; // Encoded gradient definitions
  sort?: SortOrder;
}

/** The gallery's visible list, in display order. */
export function filterGradients({
  category,
  searchQuery,
  colors,
  tags,
  favorites,
  sort = "best",
}: GalleryFilters): GradientPreset[] {
  let result: GradientPreset[] = gradients;

  // Apply category filter first
  if (category === "Favorites") {
    result = result.filter((g) => {
      const encoded = getEncodedGradient(g);
      return encoded && favorites.includes(encoded);
    });
  } else if (category !== "All") {
    result = result.filter((g) => g.category === category);
  }

  // Apply colors filter
  if (colors.length > 0) {
    result = filterGradientsByColors(result, colors);
  }

  // Apply tags filter (gradient must have ALL selected tags - AND logic)
  if (tags.length > 0) {
    result = result.filter((g) => tags.every((tag) => g.tags.includes(tag)));
  }

  // Apply search filter
  if (searchQuery.trim()) {
    const searchLower = searchQuery.toLowerCase();
    result = result.filter(
      (g) =>
        g.name.toLowerCase().includes(searchLower) ||
        (g.aka?.some((n) => n.toLowerCase().includes(searchLower)) ?? false) ||
        g.description.toLowerCase().includes(searchLower) ||
        g.tags.some((t) => t.toLowerCase().includes(searchLower)) ||
        g.colors.some((c) => c.toLowerCase().includes(searchLower)),
    );
  }

  return sortGradients(result, sort);
}

/**
 * The preset `step` places away from the current one in `list`, wrapping at
 * both ends. The current position is the preferred preset if it is in the
 * list, otherwise the first preset with the same colour stops. When the
 * current gradient is not in the list at all (a custom link, or filters that
 * exclude it), stepping forward lands on the first item and back on the last.
 */
export function getAdjacentPreset(
  list: GradientPreset[],
  current: GradientDefinition,
  step: 1 | -1,
  preferredPresetId?: string | null,
): GradientPreset | null {
  if (list.length === 0) return null;
  const signature = stopsSignature(current);
  let index = preferredPresetId
    ? list.findIndex(
        (g) =>
          g.id === preferredPresetId && signatureById.get(g.id) === signature,
      )
    : -1;
  if (index === -1) {
    index = list.findIndex((g) => signatureById.get(g.id) === signature);
  }
  const next =
    index === -1
      ? step === 1
        ? 0
        : list.length - 1
      : (index + step + list.length) % list.length;
  return list[next] ?? null;
}

function bigrams(text: string): Set<string> {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) out.add(clean.slice(i, i + 2));
  return out;
}

/* Dice coefficient on letter pairs: 1 for the same word, 0 for nothing
   shared. Forgiving of typos and of a missing or extra letter. */
function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const pair of a) if (b.has(pair)) shared++;
  return (2 * shared) / (a.size + b.size);
}

/**
 * The presets whose names (current or former) or tags come closest to a
 * search that matched nothing, best first. Empty when nothing is even close,
 * so the caller can say so instead of showing four arbitrary swatches.
 */
export function nearestGradients(query: string, limit = 4): GradientPreset[] {
  const wanted = bigrams(query);
  if (wanted.size === 0) return [];
  return gradients
    .map((g) => {
      /* A name that is close beats a tag that is close. */
      const names = [g.name, ...(g.aka ?? []), ...g.name.split(" ")];
      const score = Math.max(
        ...names.map((w) => similarity(wanted, bigrams(w))),
        ...g.tags.map((w) => similarity(wanted, bigrams(w)) * 0.8),
      );
      return { g, score };
    })
    .filter(({ score }) => score >= 0.4)
    .sort((a, b) => b.score - a.score || a.g.name.localeCompare(b.g.name))
    .slice(0, limit)
    .map(({ g }) => g);
}
