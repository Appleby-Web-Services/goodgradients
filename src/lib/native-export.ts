import type { GradientDefinition } from "./gradient-url";

/*
  SwiftUI and Jetpack Compose code for a gradient definition.

  Both tabs used to print the same fixed top-left to bottom-right linear
  gradient whatever the type and angle were, dropped the stop positions, and
  pasted the selected colour format into a hex-only slot (`Color(hex:
  "rgb(…)")`, `Color(0xFFRGB(…))`). Colours here always come from the hex
  stops, and the code uses only what ships with each framework.
*/

const round = (n: number, places = 3) => {
  const f = 10 ** places;
  const r = Math.round(n * f) / f;
  return Object.is(r, -0) ? 0 : r;
};

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* ---------- SwiftUI ---------- */

function swiftColor(hex: string): string {
  const [r, g, b] = rgb(hex).map((c) => round(c / 255));
  return `Color(red: ${r}, green: ${g}, blue: ${b})`;
}

const SWIFT_POINTS: Record<string, string> = {
  "0.5,0": ".top",
  "0.5,1": ".bottom",
  "0,0.5": ".leading",
  "1,0.5": ".trailing",
  "0,0": ".topLeading",
  "1,0": ".topTrailing",
  "0,1": ".bottomLeading",
  "1,1": ".bottomTrailing",
};

function swiftPoint(x: number, y: number): string {
  const rx = round(x);
  const ry = round(y);
  return SWIFT_POINTS[`${rx},${ry}`] ?? `UnitPoint(x: ${rx}, y: ${ry})`;
}

/**
 * Start and end of a CSS linear gradient's line, in unit coordinates (0,0 is
 * top left). CSS measures the angle clockwise from "to top" and stretches
 * the line so the first and last colours land on the corners.
 */
export function linearEndpoints(angle: number): {
  start: [number, number];
  end: [number, number];
} {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const half = (Math.abs(dx) + Math.abs(dy)) / 2;
  return {
    start: [0.5 - dx * half, 0.5 - dy * half],
    end: [0.5 + dx * half, 0.5 + dy * half],
  };
}

export function swiftUIGradient(def: GradientDefinition): string {
  const stops = def.stops
    .map(
      (s) =>
        `    .init(color: ${swiftColor(s.color)}, location: ${round(s.position / 100)})`,
    )
    .join(",\n");

  switch (def.type) {
    case "radial":
      return `// endRadius is in points: use half the view's diagonal to reach the corners
RadialGradient(
  stops: [
${stops}
  ],
  center: .center,
  startRadius: 0,
  endRadius: 200
)`;
    case "conic":
      /* CSS starts at the top, SwiftUI at the trailing edge. */
      return `AngularGradient(
  stops: [
${stops}
  ],
  center: .center,
  angle: .degrees(${round(def.angle - 90, 1)})
)`;
    case "linear":
    default: {
      const { start, end } = linearEndpoints(def.angle);
      return `LinearGradient(
  stops: [
${stops}
  ],
  startPoint: ${swiftPoint(...start)},
  endPoint: ${swiftPoint(...end)}
)`;
    }
  }
}

/* ---------- Kotlin / Jetpack Compose ---------- */

const INF = "Float.POSITIVE_INFINITY";

/* Compose's linear brush takes two offsets, and only the eight compass
   directions can be written without knowing the size it is drawn at. */
const COMPOSE_DIRECTIONS: Record<number, [string, string]> = {
  0: [`Offset(0f, ${INF})`, "Offset(0f, 0f)"],
  45: [`Offset(0f, ${INF})`, `Offset(${INF}, 0f)`],
  90: ["Offset(0f, 0f)", `Offset(${INF}, 0f)`],
  135: ["Offset(0f, 0f)", `Offset(${INF}, ${INF})`],
  180: ["Offset(0f, 0f)", `Offset(0f, ${INF})`],
  225: [`Offset(${INF}, 0f)`, `Offset(0f, ${INF})`],
  270: [`Offset(${INF}, 0f)`, "Offset(0f, 0f)"],
  315: [`Offset(${INF}, ${INF})`, "Offset(0f, 0f)"],
};

export function kotlinGradient(def: GradientDefinition): string {
  const stops = def.stops
    .map(
      (s) =>
        `  ${round(s.position / 100)}f to Color(0xFF${s.color.toUpperCase()})`,
    )
    .join(",\n");

  switch (def.type) {
    case "radial":
      return `Brush.radialGradient(
${stops}
)`;
    case "conic": {
      const turn = round((((def.angle - 90) % 360) + 360) % 360, 1);
      const note =
        turn === 0
          ? ""
          : `// Compose sweeps from 3 o'clock. Rotate the drawing by ${turn}° to match the CSS.\n`;
      return `${note}Brush.sweepGradient(
${stops}
)`;
    }
    case "linear":
    default: {
      const angle = ((def.angle % 360) + 360) % 360;
      const nearest = (Math.round(angle / 45) * 45) % 360;
      const [start, end] = COMPOSE_DIRECTIONS[nearest] ?? [
        "Offset(0f, 0f)",
        `Offset(${INF}, ${INF})`,
      ];
      const note =
        nearest === angle
          ? ""
          : `// Compose has no angle setting. This is ${nearest}°, the nearest direction to ${angle}°.\n`;
      return `${note}Brush.linearGradient(
${stops},
  start = ${start},
  end = ${end}
)`;
    }
  }
}

/* ---------- Animation ---------- */

/**
 * An animation preset's declarations with its duration replaced by the speed
 * the preview is playing at, so the copied code moves like what is on screen.
 */
export function animationPropertyAtSpeed(
  property: string,
  speedMs: number,
): string {
  const seconds = round(speedMs / 1000, 2);
  return property.replace(
    /(animation:\s*[\w-]+\s+)\d*\.?\d+m?s/,
    `$1${seconds}s`,
  );
}
