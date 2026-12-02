/*
  Regenerates every brand image from one source, so they cannot drift apart:

    public/favicon.svg            the GG mark, as outlines
    public/favicon.png            48px
    public/favicon.ico            16, 32 and 48px, for /favicon.ico requests
    public/apple-touch-icon.png   180px, square (iOS rounds it)
    public/icon-192.png           PWA, purpose "any"
    public/icon-512.png           PWA, purpose "any"
    public/icon-maskable-512.png  PWA, purpose "maskable" (mark inside the safe zone)
    public/og-image.png           1200x630 social card

  The mark is "GG" in Molle, in ink on black, with a full stop that is a
  gradient. The letters are converted to SVG outlines with opentype.js, so the
  favicon does not depend on a font loading. The PNGs are screenshots of small
  HTML pages taken with the Playwright Chromium the e2e tests already use.

  The social card is a wall of the gallery's opening gradients, read straight
  from the data, and states the real count.

  Usage: bun run brand
*/
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import opentype from "opentype.js";
import { chromium } from "playwright";
import { gradients } from "../src/data/gradients";
import { sortGradients } from "../src/lib/order";
import { DEFAULT_STOP_GRADIENT } from "../src/lib/last-gradient";

const root = resolve(import.meta.dirname, "..");
const pub = (name: string) => resolve(root, "public", name);

const INK = "#ededed";
const BLACK = "#000000";
const STOP_COLORS = ["#FCD34D", "#F97316", "#EC4899"];

const molleWoff = readFileSync(
  resolve(
    root,
    "node_modules/@fontsource/molle/files/molle-latin-400-italic.woff",
  ),
);
const plexWoff2 = readFileSync(pub("fonts/plex-mono-latin-400.woff2"));
const molle = opentype.parse(
  molleWoff.buffer.slice(
    molleWoff.byteOffset,
    molleWoff.byteOffset + molleWoff.byteLength,
  ),
);

/**
 * The mark as a standalone SVG. `inset` is the share of the canvas kept
 * clear on each side: small for a favicon, larger for a maskable icon whose
 * corners the OS will cut off. `radius` rounds the black tile.
 */
function markSVG({ inset, radius }: { inset: number; radius: number }): string {
  const size = 512;
  const fontSize = 1000;
  const path = molle.getPath("GG", 0, 0, fontSize);
  const box = path.getBoundingBox();
  const dot = fontSize * 0.085;
  const gap = fontSize * 0.035;
  const width = box.x2 - box.x1 + gap + dot * 2;
  const scale = (size * (1 - inset * 2)) / width;
  const height = (box.y2 - box.y1) * scale;
  const tx = size * inset - box.x1 * scale;
  const ty = (size - height) / 2 - box.y1 * scale;
  const cx = size * inset + (box.x2 - box.x1 + gap + dot) * scale;
  const cy = (size + height) / 2 - dot * scale;
  const stops = STOP_COLORS.map(
    (color, i) =>
      `<stop offset="${i / (STOP_COLORS.length - 1)}" stop-color="${color}"/>`,
  ).join("");
  const n = (v: number) => Number(v.toFixed(1));
  const d = path.toPathData(1);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs><linearGradient id="stop" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs>
  <rect width="${size}" height="${size}" rx="${n(size * radius)}" fill="${BLACK}"/>
  <path transform="translate(${n(tx)} ${n(ty)}) scale(${scale.toFixed(4)})" fill="${INK}" d="${d}"/>
  <circle cx="${n(cx)}" cy="${n(cy)}" r="${n(dot * scale)}" fill="url(#stop)"/>
</svg>
`;
}

const base64 = (buffer: Buffer) => buffer.toString("base64");
const fonts = `
  @font-face { font-family: "Molle"; font-style: italic; src: url(data:font/woff;base64,${base64(molleWoff)}) format("woff"); }
  @font-face { font-family: "IBM Plex Mono"; src: url(data:font/woff2;base64,${base64(plexWoff2)}) format("woff2"); }
`;

/* The social card: four rows of the opening set, then the wordmark and one
   plain line, laid out like a swatch with its label strip. */
function ogHTML(): string {
  const COLS = 8;
  const ROWS = 4;
  const tiles = sortGradients(gradients, "best")
    .slice(0, COLS * ROWS)
    .map((g) => `<i style="background:${g.gradient}"></i>`)
    .join("");
  return `<!doctype html><meta charset="utf-8"><style>${fonts}
    * { margin: 0; box-sizing: border-box; }
    body { width: 1200px; height: 630px; background: ${BLACK}; color: ${INK}; padding: 6px; display: flex; flex-direction: column; }
    .wall { flex: 1; display: grid; grid-template-columns: repeat(${COLS}, 1fr); grid-template-rows: repeat(${ROWS}, 1fr); gap: 6px; }
    .wall i { border-radius: 2px; }
    .label { height: 168px; padding: 0 34px 6px; display: flex; align-items: center; justify-content: space-between; gap: 40px; }
    .wordmark { font: italic 76px/1 "Molle"; white-space: nowrap; }
    .wordmark b { display: inline-block; width: 0.3em; height: 0.3em; margin-left: 0.12em; border-radius: 50%; background: ${DEFAULT_STOP_GRADIENT}; }
    .line { font: 20px/1.6 "IBM Plex Mono"; text-align: right; white-space: nowrap; }
    .line span { display: block; color: #9c9c9c; }
  </style>
  <div class="wall">${tiles}</div>
  <div class="label">
    <div class="wordmark">GoodGradients<b></b></div>
    <p class="line">${gradients.length} CSS gradients, animated if you like.<span>Copy as CSS, Tailwind, SwiftUI or Kotlin.</span></p>
  </div>`;
}

const any = markSVG({ inset: 0.13, radius: 0.19 });
const square = markSVG({ inset: 0.15, radius: 0 });
const maskable = markSVG({ inset: 0.24, radius: 0 });
writeFileSync(pub("favicon.svg"), any);

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function png(name: string, html: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: pub(name), omitBackground: true });
  process.stdout.write(`wrote public/${name}\n`);
}

const iconPage = (svg: string) =>
  `<body style="margin:0">${svg.replace("<svg ", '<svg style="display:block;width:100vw;height:100vh" ')}`;

await png("favicon.png", iconPage(any), 48, 48);
await png("icon-192.png", iconPage(any), 192, 192);
await png("icon-512.png", iconPage(any), 512, 512);
await png("apple-touch-icon.png", iconPage(square), 180, 180);
await png("icon-maskable-512.png", iconPage(maskable), 512, 512);
await png("og-image.png", ogHTML(), 1200, 630);

/* favicon.ico. Browsers, feed readers and search crawlers ask for this path
   whatever the page links to, and it used to answer 404. An .ico is a small
   directory followed by the images, and the images may be PNGs. */
async function ico(name: string, sizes: number[]) {
  const images: Buffer[] = [];
  for (const size of sizes) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(iconPage(any));
    images.push(await page.screenshot({ omitBackground: true }));
  }
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map((image, i) => {
    const entry = Buffer.alloc(16);
    const size = sizes[i] ?? 0;
    entry.writeUInt8(size, 0); // width
    entry.writeUInt8(size, 1); // height
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(image.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += image.length;
    return entry;
  });
  writeFileSync(pub(name), Buffer.concat([header, ...entries, ...images]));
  process.stdout.write(`wrote public/${name}\n`);
}
await ico("favicon.ico", [16, 32, 48]);

await browser.close();
