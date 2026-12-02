import type { GradientPreset } from "@/types";

/*
  Display order for the gallery.

  "best": a hand-picked opening set, then everything else walked around the
  colour wheel. Alphabetical order opened the page on Alpine Snow and
  Aluminum, which is a poor first impression for a wall of colour.

  "az": by name, for people who know what they are looking for.
*/
export type SortOrder = "best" | "az";
export const SORT_ORDERS: SortOrder[] = ["best", "az"];

/* The opening set, by name, in the order shown. Names rather than ids so the
   list reads as what it is. A name that no longer exists is skipped, and
   src/lib/order.test.ts fails so the list gets fixed. */
export const BEST_FIRST: string[] = [
  "Sunset Boulevard",
  "Northern Glow",
  "Galactic Swirl",
  "Sherbet",
  "Bioluminescent",
  "Electric Sunrise",
  "Holographic",
  "Witching Hour",
  "Burning Sky",
  "Digital Rain",
  "Opal Gem",
  "Plasma Storm",
  "Aurora Sky",
  "Sakura Bloom",
  "Tropical Storm",
  "Dragon Breath",
  "Macaron Stack",
  "Twilight Zone",
  "Mermaid",
  "Golden Hour",
  "Northern Sea",
  "Galaxy",
  "Fairy Dust",
  "Meteor Shower",
  "Paradise Island",
  "Volcanic",
  "Candy Crush",
  "Peacock Tail",
  "Summer Festival",
  "Ocean Depths",
  "Lightning Storm",
  "Miami Vice",
  "Geode Crystal",
  "Enchanted Forest",
  "Unicorn Dreams",
  "Nebula Birth",
  "Electric Dreams",
  "Cyberpunk",
  "Crystal Palace",
  "Sunset Cliff",
];

interface Lch {
  l: number;
  c: number;
  h: number;
}

/* sRGB hex to OKLCH. Hue and lightness in OKLab match what the eye sees far
   better than HSL does, which is the whole point of sorting by them. */
function hexToLch(hex: string): Lch {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const r = lin((n >> 16) & 255);
  const g = lin((n >> 8) & 255);
  const b = lin(n & 255);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  return {
    l,
    c: Math.hypot(a, bb),
    h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

const HUE_BANDS = 12;
const NEUTRAL_CHROMA = 0.04;
const SPECTRUM_SPREAD = 0.55;
/* The walk starts at red rather than at OKLCH's 0 degrees (a pink), so the
   wall runs red, orange, yellow, green, blue, violet, pink. */
const HUE_START = 15;

/**
 * Sort key for the hue walk. Three groups: gradients that span the wheel
 * (no meaningful single hue) first, then single-hue families in twelve bands
 * around the wheel, light to dark within a band, then the neutrals.
 */
export function hueKey(preset: GradientPreset): [number, number, number] {
  const stops = preset.colors.map(hexToLch);
  const lightness = stops.reduce((sum, s) => sum + s.l, 0) / stops.length;
  const chroma = stops.reduce((sum, s) => sum + s.c, 0) / stops.length;
  if (chroma < NEUTRAL_CHROMA) return [2, 0, -lightness];

  /* Chroma-weighted circular mean: a grey stop has no say in the hue. */
  let x = 0;
  let y = 0;
  let weight = 0;
  for (const s of stops) {
    x += Math.cos((s.h * Math.PI) / 180) * s.c;
    y += Math.sin((s.h * Math.PI) / 180) * s.c;
    weight += s.c;
  }
  const spread = Math.hypot(x, y) / weight;
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360 - HUE_START + 360) % 360;
  if (spread < SPECTRUM_SPREAD) return [0, hue, -lightness];
  return [1, Math.floor(hue / (360 / HUE_BANDS)), -lightness];
}

function compareKeys(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** `list` in the given order. Does not mutate its argument. */
export function sortGradients(
  list: GradientPreset[],
  order: SortOrder,
): GradientPreset[] {
  if (order === "az") {
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }
  const rank = new Map(BEST_FIRST.map((name, i) => [name, i]));
  const picked = list
    .filter((g) => rank.has(g.name))
    .sort((a, b) => (rank.get(a.name) ?? 0) - (rank.get(b.name) ?? 0));
  const rest = list
    .filter((g) => !rank.has(g.name))
    .map((g) => ({ g, key: hueKey(g) }))
    .sort((a, b) => compareKeys(a.key, b.key) || a.g.name.localeCompare(b.g.name))
    .map(({ g }) => g);
  return [...picked, ...rest];
}
