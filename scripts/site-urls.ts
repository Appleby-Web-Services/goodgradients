/*
  The site's indexable pages, in one place. The build writes sitemap.xml from
  this list (vite.config.ts) and `bun run indexnow` submits the same list.
  Paths end in a slash, matching what GitHub Pages serves and the canonical
  URL each page declares.
*/
export const SITE_HOST = "goodgradients.com";
export const SITE_ORIGIN = `https://${SITE_HOST}`;

export const SITE_PATHS = ["/", "/privacy/"] as const;

export const siteUrls = (): string[] =>
  SITE_PATHS.map((path) => `${SITE_ORIGIN}${path}`);

/** sitemap.xml with every page stamped with the given date (YYYY-MM-DD). */
export function sitemapXml(lastmod: string): string {
  const urls = siteUrls()
    .map(
      (loc) =>
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
