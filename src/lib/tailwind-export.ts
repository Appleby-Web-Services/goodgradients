import type { ColorFormat } from "@/types";
import { convertColor, convertGradientColors } from "./color-format";
import { gradientToCSS, type GradientDefinition } from "./gradient-url";

/**
 * Escape a CSS value for use inside a Tailwind arbitrary value (`[...]`).
 *
 * A class name cannot contain whitespace, so Tailwind reads `_` as a space.
 * Nothing else needs encoding: `#` is legal inside the brackets, and
 * percent-encoding it (`%23`) is passed through verbatim, which produces a
 * colour the browser rejects.
 */
export function toArbitraryValue(css: string): string {
  return css.trim().replace(/\s*,\s*/g, ",").replace(/\s+/g, "_");
}

/**
 * Tailwind classes that reproduce a gradient definition.
 *
 * The common preset shape (two stops, 135deg, edge to edge) gets the
 * idiomatic from/to utilities; everything else is emitted as one arbitrary
 * background so the angle, type and stop positions survive.
 */
export function tailwindGradientClasses(
  def: GradientDefinition,
  format: ColorFormat = "hex",
): string {
  const [first, second] = def.stops;
  const isSimpleDiagonal =
    def.type === "linear" &&
    def.angle === 135 &&
    def.stops.length === 2 &&
    first?.position === 0 &&
    second?.position === 100;

  if (isSimpleDiagonal && first && second) {
    const from = toArbitraryValue(convertColor(first.color, format));
    const to = toArbitraryValue(convertColor(second.color, format));
    return `bg-gradient-to-br from-[${from}] to-[${to}]`;
  }

  const css = convertGradientColors(gradientToCSS(def), format);
  return `bg-[${toArbitraryValue(css)}]`;
}

/**
 * Tailwind classes for an animation's `property` string, e.g.
 * "background-size: 200% 200%; animation: gradient-shift 3s ease infinite;".
 * The @keyframes rule still has to live in the consumer's CSS.
 */
export function tailwindAnimationClasses(property: string): string {
  const size = /background-size:\s*([^;]+)/.exec(property)?.[1];
  const animation = /animation:\s*([^;]+)/.exec(property)?.[1];
  return [
    size ? `bg-[length:${toArbitraryValue(size)}]` : null,
    animation ? `animate-[${toArbitraryValue(animation)}]` : null,
  ]
    .filter((c): c is string => c !== null)
    .join(" ");
}
