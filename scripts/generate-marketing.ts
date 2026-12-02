/*
  Launch images and a short screen capture for social posts. Everything is
  written to marketing/, which is not part of the site.

    marketing/ig-square.png     1080x1080  Instagram feed
    marketing/ig-portrait.png   1080x1350  Instagram feed, portrait
    marketing/ig-story.png      1080x1920  Story or Reel cover
    marketing/social.mp4        1080x1080  H.264, loops
    marketing/social.gif        540x540    the same capture, for places that want a GIF

  The stills follow the social card in generate-brand-assets.ts: a wall of the
  gallery's opening gradients read from the data, the wordmark, one line.

  The capture drives the production build in dist/ through `vite preview`:
  the wall, one gradient opened, an animation picked, Copy Code pressed. The
  page is laid out at 540x540 CSS pixels (the phone layout) and captured at
  twice that, one frame at a time, then encoded by ffmpeg. Analytics requests
  are blocked.

  Usage:
    bun run build && bun run marketing   everything
    bun run marketing stills             the three images only
    bun run marketing video              the capture only (needs dist/ and ffmpeg)
*/
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { chromium, type Locator, type Page } from "playwright";
import { gradients } from "../src/data/gradients";
import { sortGradients } from "../src/lib/order";
import { DEFAULT_STOP_GRADIENT } from "../src/lib/last-gradient";

const root = resolve(import.meta.dirname, "..");
const outDir = resolve(root, "marketing");
const out = (name: string) => resolve(outDir, name);
mkdirSync(outDir, { recursive: true });

const INK = "#ededed";
const BLACK = "#000000";
const LINE = `${gradients.length} gradients, free to copy.`;

const base64 = (path: string) => readFileSync(path).toString("base64");
const fonts = `
  @font-face { font-family: "Molle"; font-style: italic; src: url(data:font/woff;base64,${base64(resolve(root, "node_modules/@fontsource/molle/files/molle-latin-400-italic.woff"))}) format("woff"); }
  @font-face { font-family: "IBM Plex Mono"; font-weight: 500; src: url(data:font/woff2;base64,${base64(resolve(root, "public/fonts/plex-mono-latin-500.woff2"))}) format("woff2"); }
`;

interface Still {
  name: string;
  width: number;
  height: number;
  cols: number;
  /** Rows of swatches above and below the label. */
  rowsAbove: number;
  rowsBelow: number;
  /** Height of the label band, and the type sizes in it. */
  label: number;
  wordmark: number;
  line: number;
}

const STILLS: Still[] = [
  {
    name: "ig-square.png",
    width: 1080,
    height: 1080,
    cols: 4,
    rowsAbove: 3,
    rowsBelow: 0,
    label: 330,
    wordmark: 118,
    line: 44,
  },
  {
    name: "ig-portrait.png",
    width: 1080,
    height: 1350,
    cols: 4,
    rowsAbove: 4,
    rowsBelow: 0,
    label: 350,
    wordmark: 118,
    line: 44,
  },
  /* A Story hides its top and bottom edges under the app's own controls, so
     the label sits in the middle with swatches on both sides of it. */
  {
    name: "ig-story.png",
    width: 1080,
    height: 1920,
    cols: 4,
    rowsAbove: 3,
    rowsBelow: 3,
    label: 380,
    wordmark: 122,
    line: 46,
  },
];

function stillHTML(s: Still): string {
  const GAP = 8;
  const best = sortGradients(gradients, "best");
  const wall = (from: number, rows: number) =>
    rows === 0
      ? ""
      : `<div class="wall" style="grid-template-rows: repeat(${rows}, 1fr)">${best
          .slice(from, from + rows * s.cols)
          .map((g) => `<i style="background:${g.gradient}"></i>`)
          .join("")}</div>`;
  return `<!doctype html><meta charset="utf-8"><style>${fonts}
    * { margin: 0; box-sizing: border-box; }
    body { width: ${s.width}px; height: ${s.height}px; background: ${BLACK}; color: ${INK}; padding: ${GAP}px; display: flex; flex-direction: column; }
    .wall { flex: 1; display: grid; grid-template-columns: repeat(${s.cols}, 1fr); gap: ${GAP}px; }
    .wall i { border-radius: 3px; }
    .label { height: ${s.label}px; flex: none; display: flex; flex-direction: column; justify-content: center; gap: ${Math.round(s.line * 0.75)}px; padding: 0 ${44 - GAP}px; }
    .wordmark { font: italic ${s.wordmark}px/1 "Molle"; white-space: nowrap; margin-left: -0.07em; }
    .wordmark b { display: inline-block; width: 0.3em; height: 0.3em; margin-left: 0.12em; border-radius: 50%; background: ${DEFAULT_STOP_GRADIENT}; }
    .line { font: 500 ${s.line}px/1.2 "IBM Plex Mono"; white-space: nowrap; }
  </style>
  ${wall(0, s.rowsAbove)}
  <div class="label">
    <div class="wordmark">GoodGradients<b></b></div>
    <p class="line">${LINE}</p>
  </div>
  ${wall(s.rowsAbove * s.cols, s.rowsBelow)}`;
}

async function stills() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const s of STILLS) {
    await page.setViewportSize({ width: s.width, height: s.height });
    await page.setContent(stillHTML(s));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out(s.name) });
    process.stdout.write(`wrote marketing/${s.name}\n`);
  }
  await browser.close();
}

/* ---------- Screen capture ---------- */

const PORT = 4318;
const CSS_SIZE = 540;
const SCALE = 2;
const FPS = 30;
const FRAME_MS = 1000 / FPS;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/*
  The capture is taken one frame at a time rather than in real time, so it is
  30 even frames a second however busy the machine is. Between frames the
  page's clock (timers, Date) is advanced by one frame through Playwright's
  clock, and every CSS animation and transition is paused and moved on by the
  same amount. Then the frame is a screenshot.
*/
async function capture(page: Page, frameDir: string) {
  let count = 0;

  const frame = async () => {
    await page.clock.runFor(FRAME_MS);
    await page.evaluate((dt) => {
      type Tracked = Animation & { ggAt?: number };
      for (const animation of document.getAnimations() as Tracked[]) {
        // First seen: it started during this frame.
        const at = (animation.ggAt ?? 0) + dt;
        animation.ggAt = at;
        const end = animation.effect?.getComputedTiming().endTime;
        if (typeof end === "number" && Number.isFinite(end) && at >= end) {
          animation.finish();
        } else {
          animation.pause();
          animation.currentTime = at;
        }
      }
    }, FRAME_MS);
    await page.screenshot({
      path: resolve(frameDir, `${String(count++).padStart(5, "0")}.png`),
    });
  };

  const hold = async (ms: number) => {
    for (let i = Math.round(ms / FRAME_MS); i > 0; i--) await frame();
  };

  /** Scroll an element (or the page) by `dy` over `ms`, eased. */
  const glide = async (selector: string | null, dy: number, ms: number) => {
    const scrollTo = (top: number | null) =>
      page.evaluate(
        ({ selector, top }) => {
          const el = selector
            ? document.querySelector(selector)
            : document.scrollingElement;
          if (el && top !== null) el.scrollTop = top;
          return el?.scrollTop ?? 0;
        },
        { selector, top },
      );
    const from = await scrollTo(null);
    const steps = Math.max(1, Math.round(ms / FRAME_MS));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      await scrollTo(from + dy * eased);
      await frame();
    }
  };

  /** Show where a tap lands (headless Chromium draws no pointer), then tap. */
  const tap = async (target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error("nothing to tap");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.evaluate(
      ({ x, y }) => {
        const ring = document.createElement("div");
        ring.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.35);box-shadow:0 0 0 2px #fff,0 0 0 3.5px rgba(0,0,0,.55);z-index:2147483647;pointer-events:none;`;
        document.body.appendChild(ring);
        ring.animate(
          [
            { transform: "scale(.4)", opacity: 0 },
            { transform: "scale(1)", opacity: 1, offset: 0.3 },
            { transform: "scale(1)", opacity: 1, offset: 0.6 },
            { transform: "scale(1.25)", opacity: 0 },
          ],
          { duration: 700, easing: "ease-out" },
        ).onfinish = () => ring.remove();
      },
      { x, y },
    );
    await hold(260);
    await page.mouse.click(x, y);
    // Let React render what the tap caused before the next frame is taken.
    await wait(150);
  };

  // The wall, drifting down a little.
  await hold(400);
  await glide(null, 270, 1400);
  await hold(300);

  // Open one gradient.
  await tap(page.locator('[data-testid="gradient-card"]').nth(2));
  const dialog = page.getByRole("dialog");
  // The page's clock only moves with the frames, so wait in frames.
  for (let i = 0; !(await dialog.isVisible()); i++) {
    if (i > FPS) throw new Error("the gradient did not open");
    await frame();
  }
  await hold(900);

  // Down to the animations, pick one, back up to watch it move.
  const scroller = '[role="dialog"]';
  const picker = dialog.getByRole("group", { name: "Select animation" });
  const drop = ((await picker.boundingBox())?.y ?? CSS_SIZE) - 300;
  await glide(scroller, drop, 800);
  await hold(250);
  await tap(picker.getByRole("button", { name: "Wave" }));
  await hold(700);
  await glide(scroller, -drop, 800);
  await hold(1100);

  // Copy Code.
  const copy = dialog.getByRole("button", { name: "Copy code" });
  const lift = ((await copy.boundingBox())?.y ?? 0) - (CSS_SIZE - 90);
  if (lift > 0) await glide(scroller, lift, 700);
  await hold(200);
  await tap(copy);
  await hold(1200);

  return count;
}

async function video() {
  if (!existsSync(resolve(root, "dist/index.html"))) {
    throw new Error("dist/ is missing: run `bun run build` first");
  }
  if (spawnSync("ffmpeg", ["-version"]).status !== 0) {
    throw new Error("ffmpeg is not installed");
  }

  const server = spawn(
    "bunx",
    ["vite", "preview", "--port", String(PORT), "--strictPort"],
    { cwd: root, stdio: "ignore" },
  );
  const frameDir = mkdtempSync(resolve(tmpdir(), "gg-frames-"));
  const browser = await chromium.launch();
  let count = 0;
  try {
    const base = `http://localhost:${PORT}/`;
    for (let i = 0; ; i++) {
      try {
        if ((await fetch(base)).ok) break;
      } catch {
        /* not up yet */
      }
      if (i > 60) throw new Error("vite preview did not start");
      await wait(250);
    }

    const context = await browser.newContext({
      viewport: { width: CSS_SIZE, height: CSS_SIZE },
      deviceScaleFactor: SCALE,
      colorScheme: "dark",
      reducedMotion: "no-preference",
      serviceWorkers: "block",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await context.route(/posthog/i, (route) => route.abort());
    const page = await context.newPage();
    await page.clock.install();
    await page.goto(base);
    await page.waitForSelector('[data-testid="gradient-card"]');
    await page.evaluate(() => document.fonts.ready);
    await wait(800);
    await page.clock.pauseAt(new Date(Date.now() + 1000));

    count = await capture(page, frameDir);

    const size = CSS_SIZE * SCALE;
    const seconds = count / FPS;
    const ffmpeg = (args: string[]) => {
      const run = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], {
        stdio: "inherit",
      });
      if (run.status !== 0) throw new Error("ffmpeg failed");
    };
    ffmpeg([
      "-framerate", String(FPS), "-i", resolve(frameDir, "%05d.png"),
      /* It ends on the open gradient and starts on the wall, so the loop
         point dips through black instead of cutting. */
      "-vf", `scale=${size}:${size}:flags=lanczos,fade=t=in:st=0:d=0.2,fade=t=out:st=${(seconds - 0.25).toFixed(2)}:d=0.25,format=yuv420p`,
      "-c:v", "libx264", "-preset", "slow", "-crf", "17",
      "-movflags", "+faststart", "-an",
      out("social.mp4"),
    ]);
    ffmpeg([
      "-i", out("social.mp4"),
      "-vf", "fps=15,scale=540:540:flags=lanczos,split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a",
      "-loop", "0",
      out("social.gif"),
    ]);
    process.stdout.write(
      `wrote marketing/social.mp4 and marketing/social.gif (${count} frames, ${seconds.toFixed(1)}s)\n`,
    );
  } finally {
    await browser.close();
    server.kill();
    rmSync(frameDir, { recursive: true, force: true });
  }
}

const what = process.argv[2] ?? "all";
if (what === "all" || what === "stills") await stills();
if (what === "all" || what === "video") await video();
process.exit(0);
