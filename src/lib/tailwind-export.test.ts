import { describe, it, expect } from "vitest";
import { compile } from "tailwindcss";
import {
  toArbitraryValue,
  tailwindGradientClasses,
  tailwindAnimationClasses,
} from "./tailwind-export";
import type { GradientDefinition } from "./gradient-url";
import { animations } from "@/data/animations";

const threeStop: GradientDefinition = {
  type: "linear",
  angle: 90,
  stops: [
    { color: "ff0000", position: 0 },
    { color: "00ff00", position: 50 },
    { color: "0000ff", position: 100 },
  ],
};

/* Compile class names with the Tailwind this repo ships, so "valid" means
   what Tailwind actually emits rather than what we think it should. */
async function build(classNames: string): Promise<string> {
  const compiler = await compile("@tailwind utilities;");
  return compiler.build(classNames.split(/\s+/));
}

describe("toArbitraryValue", () => {
  it("replaces whitespace with underscores and tightens commas", () => {
    expect(toArbitraryValue("rgb(255, 0, 0) 10%")).toBe("rgb(255,0,0)_10%");
  });
});

describe("tailwindGradientClasses", () => {
  it("never percent-encodes the hash", () => {
    for (const type of ["linear", "radial", "conic"] as const) {
      const cls = tailwindGradientClasses({ ...threeStop, type });
      expect(cls).not.toContain("%23");
      expect(cls).not.toMatch(/\s/);
    }
  });

  it("compiles to the same gradient the CSS tab shows", async () => {
    const css = await build(tailwindGradientClasses(threeStop));
    expect(css).toContain(
      "background-image: linear-gradient(90deg,#ff0000 0%,#00ff00 50%,#0000ff 100%)",
    );
  });

  it("compiles radial and conic gradients", async () => {
    const radial = await build(
      tailwindGradientClasses({ ...threeStop, type: "radial" }),
    );
    expect(radial).toContain("background-image: radial-gradient(circle,#ff0000 0%");
    const conic = await build(
      tailwindGradientClasses({ ...threeStop, type: "conic" }),
    );
    expect(conic).toContain("background-image: conic-gradient(from 90deg,#ff0000 0%");
  });

  it("compiles non-hex colour formats", async () => {
    const cls = tailwindGradientClasses(threeStop, "rgb");
    expect(cls).not.toMatch(/\s/);
    const css = await build(cls);
    expect(css).toContain("linear-gradient(90deg,rgb(255,0,0) 0%");
  });

  it("uses from/to utilities for the two-stop 135deg preset shape", async () => {
    const cls = tailwindGradientClasses({
      type: "linear",
      angle: 135,
      stops: [
        { color: "667eea", position: 0 },
        { color: "764ba2", position: 100 },
      ],
    });
    expect(cls).toBe("bg-gradient-to-br from-[#667eea] to-[#764ba2]");
    const css = await build(cls);
    expect(css).toContain("--tw-gradient-from: #667eea");
    expect(css).toContain("--tw-gradient-to: #764ba2");
  });

  it("keeps a changed angle instead of collapsing to to-br", () => {
    const cls = tailwindGradientClasses({
      type: "linear",
      angle: 45,
      stops: [
        { color: "667eea", position: 0 },
        { color: "764ba2", position: 100 },
      ],
    });
    expect(cls).toBe("bg-[linear-gradient(45deg,#667eea_0%,#764ba2_100%)]");
  });
});

describe("tailwindAnimationClasses", () => {
  it("returns nothing for the static preset", () => {
    expect(tailwindAnimationClasses("")).toBe("");
  });

  it("compiles every animation preset", async () => {
    for (const anim of animations.filter((a) => a.id !== "none")) {
      const cls = tailwindAnimationClasses(anim.property);
      const css = await build(cls);
      expect(css, anim.id).toContain("animation: gradient-");
      if (anim.property.includes("background-size")) {
        expect(css, anim.id).toContain("background-size:");
      }
    }
  });
});
