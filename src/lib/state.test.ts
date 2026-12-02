import { describe, it, expect } from "vitest";
import {
  buildURL,
  getMinimalShareState,
  parseURLState,
  serializeStateToURL,
} from "./state";
import type { AppState } from "@/types";
import { allTags, gradients } from "@/data/gradients";
import { generateCSV } from "./csv-export";
import { convertGradientColors } from "./color-format";

const base: AppState = {
  view: "gallery",
  selectedGradient: null,
  selectedAnimationId: null,
  category: "All",
  searchQuery: "",
  colors: [],
  tags: [],
  gradientType: "linear",
  isAnimating: true,
  previewMode: "background",
  colorFormat: "hex",
  animationSpeed: 3000,
};

describe("search query in the URL", () => {
  it("survives the state -> URL -> state round trip", () => {
    const minimal = getMinimalShareState({ ...base, searchQuery: "coral reef" });
    const params = serializeStateToURL(minimal);
    expect(params.get("q")).toBe("coral reef");
    expect(parseURLState(params).searchQuery).toBe("coral reef");
  });

  it("is omitted when empty", () => {
    const params = serializeStateToURL(getMinimalShareState(base));
    expect(params.has("q")).toBe(false);
  });
});

describe("buildURL", () => {
  it("carries utm_* parameters through a rewrite", () => {
    const url = buildURL(
      { searchQuery: "coral" },
      { pathname: "/", search: "?utm_source=hn&utm_campaign=launch&junk=1" },
    );
    expect(url).toBe("/?q=coral&utm_source=hn&utm_campaign=launch");
  });

  it("returns the bare path when there is nothing to encode", () => {
    expect(buildURL({}, { pathname: "/", search: "" })).toBe("/");
  });
});

describe("filter values that do not exist", () => {
  const parse = (query: string) => parseURLState(new URLSearchParams(query));

  it("drops an unknown category", () => {
    expect(parse("c=Nonsense").category).toBeUndefined();
  });

  it("keeps a real category, whatever its case", () => {
    expect(parse("c=Purple").category).toBe("Purple");
    expect(parse("c=favorites").category).toBe("Favorites");
  });

  it("drops unknown tags and keeps the real ones beside them", () => {
    const real = allTags[0] ?? "";
    expect(parse("tags=nonsense").tags).toBeUndefined();
    expect(parse(`tags=nonsense,${real.toUpperCase()},${real}`).tags).toEqual([
      real,
    ]);
  });
});

describe("hex case in exports", () => {
  it("is lower case in copied CSS and in the CSV", () => {
    const upper = /#[0-9a-f]*[A-F][0-9a-fA-F]*\b/;
    const preset = gradients[0];
    expect(preset?.gradient).toMatch(upper);
    expect(convertGradientColors(preset?.gradient ?? "", "hex")).not.toMatch(
      upper,
    );
    expect(generateCSV(gradients.slice(0, 5))).not.toMatch(upper);
  });
});
