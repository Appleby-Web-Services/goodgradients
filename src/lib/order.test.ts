import { describe, expect, it } from "vitest";
import { gradients } from "@/data/gradients";
import { BEST_FIRST, hueKey, sortGradients } from "./order";

describe("gallery order", () => {
  it("opening set names real, distinct presets", () => {
    const names = new Set(gradients.map((g) => g.name));
    expect(BEST_FIRST.filter((n) => !names.has(n))).toEqual([]);
    expect(new Set(BEST_FIRST).size).toBe(BEST_FIRST.length);
  });

  it("best-first opens with the hand-picked set and keeps every preset", () => {
    const sorted = sortGradients(gradients, "best");
    expect(sorted.slice(0, BEST_FIRST.length).map((g) => g.name)).toEqual(
      BEST_FIRST,
    );
    expect(sorted).toHaveLength(gradients.length);
    expect(new Set(sorted).size).toBe(gradients.length);
  });

  it("puts the neutrals last in the hue walk, light before dark", () => {
    const sorted = sortGradients(gradients, "best");
    expect(sorted.at(-1)?.name).toBe("Jet Black");
    const groups = sorted.slice(BEST_FIRST.length).map((g) => hueKey(g)[0]);
    expect(groups).toEqual([...groups].sort((a, b) => a - b));
  });

  it("A-Z sorts by name and leaves the input alone", () => {
    const before = gradients.map((g) => g.id);
    const names = sortGradients(gradients, "az").map((g) => g.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(gradients.map((g) => g.id)).toEqual(before);
  });
});
