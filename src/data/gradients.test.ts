import { readFileSync } from "node:fs";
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

  /* The count is written out by hand in places a build step does not reach.
     This is what stops "500+" coming back when the data changes. */
  it.each(["index.html", "public/manifest.json", "public/404.html", "README.md"])(
    "%s states the real number of gradients",
    (file) => {
      const text = readFileSync(file, "utf8");
      const claims = [...text.matchAll(/(\d{3,})\+?\s+(?:CSS |curated |unique )?gradient/gi)];
      expect(claims.length).toBeGreaterThan(0);
      for (const claim of claims) {
        expect(claim[0]).toMatch(new RegExp(`^${gradients.length}\\s`));
      }
    },
  );
});
