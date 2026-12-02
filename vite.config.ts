import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

/*
  Emit dist/privacy/index.html: the built index.html with its own title and
  canonical URL.

  GitHub Pages has no rewrite rules, so /privacy had no file behind it. It was
  answered by 404.html (status 404) which then redirected into the app. The
  page worked for people but was a 404 to crawlers and link checkers. With a
  real file at privacy/index.html the host answers 200 and the app renders the
  policy from the pathname as before.
*/
const PRIVACY_TITLE = 'Privacy Policy - Good Gradients';
function privacyPage(): Plugin {
  return {
    name: 'emit-privacy-page',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset' || typeof index.source !== 'string') {
        this.error('emit-privacy-page: index.html not found in the bundle');
      }
      const replacements: [RegExp, string][] = [
        [/<title>[\s\S]*?<\/title>/, `<title>${PRIVACY_TITLE}</title>`],
        [
          /<link rel="canonical" href="[^"]*"\s*\/?>/,
          '<link rel="canonical" href="https://goodgradients.com/privacy/" />',
        ],
      ];
      let html = index.source;
      for (const [pattern, replacement] of replacements) {
        if (!pattern.test(html)) {
          this.error(`emit-privacy-page: ${pattern} did not match index.html`);
        }
        html = html.replace(pattern, replacement);
      }
      this.emitFile({
        type: 'asset',
        fileName: 'privacy/index.html',
        source: html,
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    privacyPage(),
    visualizer({
      filename: 'bundle-stats.html',
      open: false,
      gzipSize: true,
    }),
    VitePWA({
      registerType: 'autoUpdate',
      /* Inline the registration snippet instead of emitting registerSW.js.
         As a separate file it was a render-blocking request for ~300 ms to do
         nothing but call navigator.serviceWorker.register. */
      injectRegister: 'inline',
      /* The manifest is public/manifest.json, linked from index.html. The
         plugin used to generate a second one with different names, colours
         and icons, and inject a second <link rel="manifest">. One file. */
      manifest: false,
      workbox: {
        /* Fonts are deliberately excluded from the precache. Each is declared
           with a unicode-range, so the browser downloads only the subset it
           needs; the glob pulled every one of them regardless. They are picked
           up by the runtime cache below on first real use instead. */
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg}',
          /* The three latin files the interface is set in (about 45 KB).
             Left to the runtime cache they were missed: on a first visit the
             page loads them before the service worker is in control, so an
             offline reload fell back to a system monospace. */
          'fonts/plex-mono-latin-*.woff2',
          'assets/molle-latin-400-italic-*.woff2',
        ],
        /* Only the two real pages fall back to the app shell. Any other
           address goes to the network and gets the host's 404 page, instead
           of the gallery under a wrong URL. */
        navigateFallbackAllowlist: [/^\/(privacy\/?)?(\?.*)?$/],
        /* The social card is for crawlers; no visitor's browser needs it. */
        globIgnores: ['**/og-image.png', '404.html'],
        runtimeCaching: [
          {
            /* Self-hosted fonts, cached on first use. The google-fonts rule
               that used to live here went out with the CDN. */
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'font-cache',
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Use root path since we have a custom domain (goodgradients.com)
  base: '/',
  build: {
    target: 'esnext',
    outDir: 'dist',
    /* Lighthouse best-practices wants a source map for the first-party
       bundle, and finds it via the //# sourceMappingURL comment — so this has
       to be `true`, not `hidden`. Browsers only fetch a .map with devtools
       open, so a real visitor pays for the comment and nothing else. */
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: false,
  },
});
