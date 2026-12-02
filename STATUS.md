# Good Gradients Status

**As of 2026-12-01.** Live at https://goodgradients.com, deployed from `main`.

The pre-launch fixes described below are on the local branch
`launch/finish-unfinished`, and the design and branding pass is on
`launch/design`, which is cut from it. Both are committed but **not pushed,
merged or deployed**; boxes marked _(branch)_ or _(design)_ become true in
production only once those branches ship.

Levels follow `~/dev/.claude/reference/definition-of-done.md`.

---

## Done

MVP released: the product works and is reachable.

### Product

- [x] 381 gradient presets in `src/data/gradients.ts`, one per distinct gradient, every name unique _(design; main has 560 entries with 179 duplicates)_
- [x] Gallery opens on a hand-picked set of 40, then walks the hue wheel; A-Z is a sort option (`?s=az`) _(design)_
- [x] 8 animation presets (shift, wave, flow, shimmer, sway, drift, pulse, breathe) plus "No animation"
- [x] Linear, radial and conic types with angle control
- [x] Export tabs: CSS, Tailwind, SwiftUI, Kotlin, AI description; CSV download of the current list
- [x] Tailwind export compiles under Tailwind 4, including non-hex color formats and the selected animation _(branch)_
- [x] Color formats: HEX, RGB, RGBA, HSL, HSLA
- [x] Favorites in localStorage
- [x] Shareable URL state (gradient, animation, filters)
- [x] Search query `q` round-trips through the URL _(branch)_
- [x] Search on mobile _(branch)_
- [x] Keyboard shortcuts: `/`, `Esc`, `c`, `f`, `Space`
- [x] `←` / `→` step through gradients in the modal _(branch)_
- [x] Modal keeps the gradient's name when type or angle changes _(branch)_
- [x] WCAG contrast ratios and recommended text colors
- [x] Light / dark theme toggle
- [x] Swatch-wall gallery, two columns on phones; name and stops on a label strip (hover or focus with a mouse, always on for touch) _(design)_
- [x] Hue dots replace the color dropdown; preview mode, gradient type and color format share one Display menu _(design)_
- [x] Modal: gradient on top, code and Copy under it, Animate visible, settings and contrast in a side column, previous / next buttons _(design)_
- [x] Fullscreen preview shows the gradient's name and CSS _(design)_
- [x] Empty search shows the nearest names and a Surprise me button _(design)_
- [x] Splash screen removed _(design)_
- [x] PWA with offline support
- [x] Privacy policy page
- [x] Floating buttons no longer overlap each other or the footer _(branch)_
- [x] Animation Studio removed (animation lives in the filter bar and the modal)

### Engineering

- [x] React 19, Vite 6, Tailwind CSS 4, TypeScript strict
- [x] `bun run build` passes
- [x] Unit tests: 137 passing (Vitest) _(design; 128 on the fix branch, 109 on main)_
- [x] E2E + accessibility tests: 61 passing (Playwright, Chromium) _(branch; 53 on main; 21 rewritten for the redesign)_
- [x] `bun run verify` on the design branch (local preview, 2026-12-01): axe clean at 393px and 1440px, LCP 1.32 s, CLS 0.0001, 296 KB transferred
- [x] A unit test fails if the gradient count in `index.html`, `public/manifest.json` or `README.md` drifts from the data _(design)_
- [x] ESLint: 0 errors _(branch; 8 on main)_
- [x] Lint is part of `bun run verify` and of the CI job that gates deploy _(branch)_
- [x] No Radix "Missing Description" warning from the dialog or filter sheet _(branch)_
- [x] Dead code removed: GitHubStars, ui/select, ui/tabs, three unused Radix packages _(branch)_; ui/badge, ui/tooltip, `@radix-ui/react-tooltip`, SplashScreen, AnimatedLogo _(design)_
- [x] Fonts: IBM Plex Mono (2 weights, 30 KB) replaces Inter (48 KB); Molle kept for the wordmark _(design)_
- [x] Scripts use bun throughout (deploy script, Playwright webServer) _(branch)_

### Infrastructure and basic SEO

- [x] Custom domain with HTTPS (goodgradients.com)
- [x] CI/CD: GitHub Actions deploys to GitHub Pages on push to main, gated on tests
- [x] Daily uptime workflow
- [x] Lighthouse (deployed, mobile, 2026-09-13): performance 98, accessibility 100, best practices 100, SEO 100 (`docs/perf-results.md`)
- [x] Title, meta description, Open Graph and Twitter tags, favicon
- [x] `robots.txt` and `sitemap.xml`
- [x] Structured data no longer contains a fabricated `aggregateRating` or an inflated animation count _(branch)_
- [x] `/privacy/` is in the sitemap, has its own title, and is emitted as a static page so GitHub Pages answers 200 instead of 404 _(branch; the 200 is confirmed on `vite preview`, not yet on GitHub Pages)_
- [x] GitHub links point at `Appleby-Web-Services/goodgradients` _(branch)_

---

## Done-Done

Go-to-market: discoverable and promoted. Unchecked items could not be
confirmed from the repository; several need a login to a third-party console.

### Search engine indexing

- [ ] Google Search Console verified and sitemap submitted
- [ ] Bing Webmaster Tools verified (also covers Yahoo, DuckDuckGo, Ecosia)
- [ ] Resubmit the sitemap after this branch deploys (it gains `/privacy/` and new lastmod dates)

### Analytics and tracking

- [x] PostHog wired in and loaded after idle (key supplied at build time by CI)
- [x] Custom events: `gradient_copied`, `export_format_changed`, `favorite_toggled`, `animation_selected`, `share_link_copied`, `search_performed` _(branch; verified against a stubbed PostHog endpoint, not the real project)_
- [x] `utm_*` parameters survive the URL rewrite and reach the pageview _(branch; same verification)_
- [ ] Confirm the events and a UTM-tagged visit show up in the real PostHog project after deploy
- [ ] Privacy policy reviewed against what is now sent (search terms are included in `search_performed`)

### Landing page

- [x] Mobile-responsive
- [x] og-image.png (1200x630), favicon, PWA icons, all generated from one GG mark and the real data by `bun run brand` _(design)_
- [x] One web manifest (`public/manifest.json`) with separate `any` and `maskable` icons; the plugin-generated duplicate is off _(design)_
- [ ] Screenshots / GIF / demo video for launch posts

### Support and legal

- [x] Support channel: GitHub Issues with bug, feature and gradient-submission templates
- [x] Privacy policy, MIT license, copyright notice

### Launch promotion (need 2-3 channels)

- [ ] Product Hunt
- [ ] Hacker News "Show HN"
- [ ] Reddit (r/webdev, r/css, r/SideProject)
- [ ] Dev.to article
- [ ] Twitter/X thread

Draft copy for these is in the appendix.

---

## Open decisions

- [ ] **Ship the branch.** Review `launch/finish-unfinished`, merge to main, let CI deploy.
- [ ] **Ship the design branch.** Review `launch/design` (it contains `launch/finish-unfinished`), merge, let CI deploy. Then check the social card with a link-preview debugger: crawlers cache the old image.
- [x] ~~"500+ gradients" claim.~~ Resolved on `launch/design`: de-duplicated to 381 and every claim restated as the plain number.
- [ ] **Design calls left to taste** (all on `launch/design`): the 40 names in `BEST_FIRST` (`src/lib/order.ts`); the wordmark's gradient full stop; an all-monospace interface; hearts in ink instead of red; the footer and empty-state copy; the renamed presets (Kingfisher, Violet Core, Indigo Dusk and twelve that took a duplicate's name).
- [ ] **Launch copy below still says "500+" and "designer-curated".** It is draft copy and was left alone; rewrite it against the real number before posting.
- [ ] **`keywords` meta tag** was removed with the rest of the filler meta (`language`, `revisit-after`). Search engines ignore all three; put it back if you disagree.
- [ ] **`src/lib/export.ts`.** Nothing imports it; the modal builds its own export strings. Its Tailwind output was fixed on the branch, but the file is dead. Delete it, or route the modal through it.
- [ ] **Browser history.** Every gradient change in the modal (arrow keys, type, each angle step) pushes a history entry, so Back can take many presses to leave. Decide whether in-modal changes should replace instead of push.
- [ ] **Global shortcuts outside the modal.** `Space`, `c` and `f` are intercepted even when no modal is open; `Space` in particular is swallowed page-wide. Not changed on the branch.
- [ ] **Search terms in analytics.** `search_performed` sends the query text (trimmed, lowercased, max 64 chars). Keep, or send only the length.
- [ ] **Tracked build artefacts and the design export.** `bundle-stats.html`, `tsconfig*.tsbuildinfo` and `original/` are committed. Untrack or keep.
- [ ] **Roadmap phases 2-3** in `TODO.md` (complex gradients library and beyond): schedule or shelve. `TODO.md` phase 1 still lists Animation Studio removal, which is done.
- [ ] **Later (Done-Done-Done):** error tracking (Sentry), auto theme, gradient editor, AI gradient generator, collections, Figma plugin, VS Code extension.

---

## Key URLs

| Resource       | URL                                                      |
| -------------- | -------------------------------------------------------- |
| Production     | https://goodgradients.com                                |
| GitHub repo    | https://github.com/Appleby-Web-Services/goodgradients    |
| Privacy policy | https://goodgradients.com/privacy/                       |
| Sitemap        | https://goodgradients.com/sitemap.xml                    |
| OG image       | https://goodgradients.com/og-image.png                   |
| Search Console | https://search.google.com/search-console                 |
| Bing Webmaster | https://www.bing.com/webmasters                          |

---

## Appendix: launch copy drafts

#### Target Channels

| Channel                          | Priority | Best Time           | Notes                  |
| -------------------------------- | -------- | ------------------- | ---------------------- |
| **Product Hunt**                 | High     | Tue-Thu 12:01 AM PT | Schedule in advance    |
| **Hacker News**                  | High     | Tue-Thu morning     | "Show HN:" format      |
| **Reddit r/webdev**              | High     | Self-promo Saturday | Most traffic           |
| **Reddit r/css**                 | High     | Anytime             | Niche but engaged      |
| **Reddit r/SideProject**         | Medium   | Anytime             | Good for feedback      |
| **Reddit r/InternetIsBeautiful** | Medium   | Anytime             | If visually impressive |
| **Dev.to**                       | Medium   | Anytime             | Write build article    |
| **Twitter/X**                    | Medium   | Launch day          | Thread with GIF        |

#### Product Hunt Launch

**Tagline (60 chars max):**

> 500+ gradients with animations to make your UI stand out

**Description:**

> Designer-curated gradients that help you build memorable brands. Add eye-catching animations, export to CSS, Tailwind, SwiftUI, Kotlin, CSV, or AI-ready descriptions. Linear, radial, and conic gradients. No signup, works offline.

**First Comment (as maker):**

> Hey Product Hunt! 👋
>
> I built Good Gradients because picking the right gradient shouldn't slow down your design workflow.
>
> **What makes it different:**
>
> - 500+ designer-curated gradients (not random color combinations)
> - 8 eye-catching animations to make your UI memorable
> - One-click export to CSS, Tailwind, SwiftUI, Kotlin, CSV, AI agents
> - WCAG contrast checking so your text stays readable
> - Shareable URLs - send gradients to teammates
> - PWA that works offline
>
> Perfect for landing pages, app backgrounds, buttons, and brand identity work.
>
> What UI elements do you use gradients for most?

**Product Hunt Checklist:**

- [ ] Create/update maker profile
- [ ] Prepare 5 images:
  1. Hero: Gallery view with gradient cards
  2. Detail: Gradient modal with code export
  3. GIF: Animation demo
  4. Mobile: Responsive view
  5. Features: Code export options
- [ ] Write first comment
- [ ] Schedule launch (Tuesday-Thursday)
- [ ] Prepare social posts
- [ ] Line up 5-10 supporters to upvote/comment

#### Hacker News

**Title:**

> Show HN: Good Gradients – 500+ animated CSS gradients with multi-platform export

**Post body (keep short):**

> I built a gradient library with 500+ designer-curated presets and 8 animation effects. Export to CSS, Tailwind, SwiftUI, Kotlin, CSV, or AI-ready descriptions.
>
> Useful for: landing pages, app backgrounds, buttons, brand identity, design systems.
>
> Features: linear/radial/conic gradients, WCAG contrast checking, shareable URLs, PWA.
>
> https://goodgradients.com
>
> Open source: https://github.com/Appleby-Web-Services/goodgradients

#### Reddit Posts

**r/webdev Title:**

> [Self-Promo Saturday] 500+ animated CSS gradients with export to Tailwind, SwiftUI, Kotlin & AI agents

**r/css Title:**

> 500+ CSS gradients with animations - export to Tailwind, SwiftUI, Kotlin, CSV, AI

**Post template:**

> Hey everyone! I built Good Gradients - 500+ designer-curated gradients to make your UI stand out.
>
> **Why I built it:** Picking the right gradient shouldn't slow down your workflow. These are hand-picked to actually look good together.
>
> **Features:**
>
> - 8 eye-catching animation effects
> - Export to CSS, Tailwind, SwiftUI, Kotlin, CSV, AI agents
> - Linear, radial, and conic gradients
> - WCAG contrast checking for readable text
> - Shareable URLs
> - PWA (works offline)
>
> Great for: landing pages, app backgrounds, buttons, brand identity.
>
> Link: https://goodgradients.com
>
> Open source: https://github.com/Appleby-Web-Services/goodgradients
>
> What do you use gradients for in your projects?

#### Twitter/X Thread

```
🎨 Good Gradients

500+ designer-curated gradients to make your UI stand out.

Add eye-catching animations ✨
Export to CSS, Tailwind, SwiftUI, Kotlin, CSV, AI agents

Perfect for:
• Landing pages
• App backgrounds
• Brand identity
• Design systems

https://goodgradients.com

🧵 Here's what makes it different...
```

Corrected on 2026-12-01: the animation count (was "10+") and the repository URL.
Not yet corrected: the gradient count. These drafts predate the de-duplication; the real number is 381.
