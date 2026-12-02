import { describe, it, expect } from "vitest";
import {
  animationPropertyAtSpeed,
  kotlinGradient,
  linearEndpoints,
  swiftUIGradient,
} from "./native-export";
import type { GradientDefinition } from "./gradient-url";
import { animations } from "@/data/animations";

const def: GradientDefinition = {
  type: "linear",
  angle: 135,
  stops: [
    { color: "ff0000", position: 0 },
    { color: "00ff00", position: 40 },
    { color: "0000ff", position: 100 },
  ],
};

describe("linearEndpoints", () => {
  it("runs corner to corner at 135deg, like CSS", () => {
    const { start, end } = linearEndpoints(135);
    expect(start[0]).toBeCloseTo(0);
    expect(start[1]).toBeCloseTo(0);
    expect(end[0]).toBeCloseTo(1);
    expect(end[1]).toBeCloseTo(1);
  });

  it("runs left to right at 90deg", () => {
    const { start, end } = linearEndpoints(90);
    expect(start[0]).toBeCloseTo(0);
    expect(start[1]).toBeCloseTo(0.5);
    expect(end[0]).toBeCloseTo(1);
    expect(end[1]).toBeCloseTo(0.5);
  });
});

describe("swiftUIGradient", () => {
  it("uses built-in initialisers and keeps the stop positions", () => {
    const code = swiftUIGradient(def);
    expect(code).not.toContain("Color(hex:");
    expect(code).toContain(
      ".init(color: Color(red: 0, green: 1, blue: 0), location: 0.4)",
    );
    expect(code).toContain("startPoint: .topLeading");
    expect(code).toContain("endPoint: .bottomTrailing");
  });

  it("follows the angle", () => {
    expect(swiftUIGradient({ ...def, angle: 90 })).toContain(
      "startPoint: .leading",
    );
    /* Off the diagonals the CSS gradient line starts outside the box. */
    expect(swiftUIGradient({ ...def, angle: 155 })).toContain(
      "startPoint: UnitPoint(x: 0.219, y: -0.102)",
    );
  });

  it("follows the type", () => {
    expect(swiftUIGradient({ ...def, type: "radial" })).toContain(
      "RadialGradient(",
    );
    const conic = swiftUIGradient({ ...def, type: "conic", angle: 0 });
    expect(conic).toContain("AngularGradient(");
    expect(conic).toContain("angle: .degrees(-90)");
  });
});

describe("kotlinGradient", () => {
  it("emits ARGB literals with stop positions", () => {
    const code = kotlinGradient(def);
    expect(code).toContain("0.4f to Color(0xFF00FF00)");
    expect(code).toContain(
      "end = Offset(Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY)",
    );
    expect(code).not.toContain("//");
  });

  it("only ever puts hex digits in a colour literal", () => {
    for (const type of ["linear", "radial", "conic"] as const) {
      const literals = kotlinGradient({ ...def, type }).match(/Color\([^)]*\)/g);
      expect(literals).toHaveLength(3);
      for (const l of literals ?? []) expect(l).toMatch(/^Color\(0xFF[0-9A-F]{6}\)$/);
    }
  });

  it("says so when the angle has to be rounded", () => {
    const code = kotlinGradient({ ...def, angle: 100 });
    expect(code).toContain("This is 90°, the nearest direction to 100°");
    expect(code).toContain("end = Offset(Float.POSITIVE_INFINITY, 0f)");
  });

  it("follows the type", () => {
    expect(kotlinGradient({ ...def, type: "radial" })).toContain(
      "Brush.radialGradient(",
    );
    expect(kotlinGradient({ ...def, type: "conic" })).toContain(
      "Brush.sweepGradient(",
    );
  });
});

describe("animationPropertyAtSpeed", () => {
  it("replaces every preset's duration and nothing else", () => {
    for (const a of animations.filter((a) => a.property)) {
      const out = animationPropertyAtSpeed(a.property, 2500);
      expect(out).toMatch(/animation: [\w-]+ 2\.5s /);
      expect(out.replace(/ 2\.5s /, " X ")).toBe(
        a.property.replace(/(animation: [\w-]+) [\d.]+s /, "$1 X "),
      );
    }
  });
});
