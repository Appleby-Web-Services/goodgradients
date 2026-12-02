import { describe, it, expect } from "vitest";
import {
  buildURL,
  getMinimalShareState,
  parseURLState,
  serializeStateToURL,
} from "./state";
import type { AppState } from "@/types";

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
