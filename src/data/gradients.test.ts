import { describe, expect, it } from "vitest";
import { gradients } from "./gradients";
import { parseGradientCSS } from "@/lib/gradient-url";
import { stopsSignature } from "@/lib/gallery";

const duplicates = (values: string[]) =>
  values.filter((v, i) => values.indexOf(v) !== i);

describe("gradient presets", () => {
  it("has no two presets with the same gradient", () => {
    const signatures = gradients.map((g) => {
      const def = parseGradientCSS(g.gradient);
      expect(def, g.id).not.toBeNull();
      return def ? stopsSignature(def) : g.id;
    });
    expect(duplicates(signatures)).toEqual([]);
  });

  it("has unique names and ids", () => {
    expect(duplicates(gradients.map((g) => g.name.toLowerCase()))).toEqual([]);
    expect(duplicates(gradients.map((g) => g.id))).toEqual([]);
  });
});
