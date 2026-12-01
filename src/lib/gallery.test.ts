import { describe, it, expect } from "vitest";
import { gradients } from "@/data/gradients";
import { parseGradientCSS } from "./gradient-url";
import {
  filterGradients,
  getAdjacentPreset,
  getGradientName,
} from "./gallery";

const all = filterGradients({
  category: "All",
  searchQuery: "",
  colors: [],
  tags: [],
  favorites: [],
});

function defOf(index: number) {
  const preset = all[index];
  if (!preset) throw new Error(`no preset at ${index}`);
  const def = parseGradientCSS(preset.gradient);
  if (!def) throw new Error(`unparseable preset ${preset.id}`);
  return { preset, def };
}

describe("getGradientName", () => {
  it("keeps the preset name when type or angle changes", () => {
    const { preset, def } = defOf(0);
    expect(getGradientName(def, preset.id)).toBe(preset.name);
    expect(getGradientName({ ...def, type: "radial" }, preset.id)).toBe(
      preset.name,
    );
    expect(getGradientName({ ...def, angle: 45 }, preset.id)).toBe(preset.name);
    // Without knowing which card was opened it still resolves to a name
    expect(getGradientName({ ...def, angle: 45 })).not.toBeNull();
  });

  it("returns null for colours that match no preset", () => {
    expect(
      getGradientName({
        type: "linear",
        angle: 135,
        stops: [
          { color: "010203", position: 0 },
          { color: "040506", position: 100 },
        ],
      }),
    ).toBeNull();
  });
});

describe("getAdjacentPreset", () => {
  it("steps forward and back through the visible order", () => {
    const { preset, def } = defOf(1);
    expect(getAdjacentPreset(all, def, 1, preset.id)).toBe(all[2]);
    expect(getAdjacentPreset(all, def, -1, preset.id)).toBe(all[0]);
  });

  it("wraps at both ends", () => {
    const first = defOf(0);
    const last = defOf(all.length - 1);
    expect(getAdjacentPreset(all, first.def, -1, first.preset.id)).toBe(
      all[all.length - 1],
    );
    expect(getAdjacentPreset(all, last.def, 1, last.preset.id)).toBe(all[0]);
  });

  it("can walk the whole list despite presets that share colours", () => {
    // Regression guard: resolving position by colours alone would bounce
    // between duplicates forever instead of advancing.
    let { preset, def } = defOf(0);
    const seen = new Set<string>([preset.id]);
    for (let i = 1; i < all.length; i++) {
      const next = getAdjacentPreset(all, def, 1, preset.id);
      if (!next) throw new Error("navigation stopped");
      const nextDef = parseGradientCSS(next.gradient);
      if (!nextDef) throw new Error("unparseable");
      preset = next;
      def = nextDef;
      seen.add(next.id);
    }
    expect(seen.size).toBe(gradients.length);
  });

  it("enters the list from outside it", () => {
    const outsider = {
      type: "linear" as const,
      angle: 135,
      stops: [
        { color: "010203", position: 0 },
        { color: "040506", position: 100 },
      ],
    };
    expect(getAdjacentPreset(all, outsider, 1)).toBe(all[0]);
    expect(getAdjacentPreset(all, outsider, -1)).toBe(all[all.length - 1]);
    expect(getAdjacentPreset([], outsider, 1)).toBeNull();
  });
});
