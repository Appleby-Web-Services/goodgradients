# Good Gradients - Claude Code Project Memory

## Project Overview
Good Gradients is a production-quality CSS gradient & animation tool for frontend engineers. It prioritizes interoperability (Tailwind + vanilla CSS exports), visual sophistication, and URL-based shareability.

## Tech Stack
- **Package Manager**: bun
- **Framework**: Vite 6 + React 19 + TypeScript (strict mode)
- **Styling**: Tailwind CSS 4 (`@tailwindcss/vite`) for UI, custom CSS for gradients/animations
- **State**: Custom state model with URL serialization
- **Testing**: Vitest unit tests (`src/**/*.test.ts`), Playwright E2E + axe-core (`e2e/`)
- **Analytics**: PostHog, loaded lazily after idle; typed events in `src/lib/analytics.ts`
- **Deployment**: GitHub Pages (custom domain goodgradients.com), PWA via vite-plugin-pwa

## Architecture Decisions

### State Model
Shareable state is encoded in URL query parameters (`src/lib/state.ts`,
`src/lib/gradient-url.ts`). Only non-default values are written.
- An open gradient is one history entry: opening pushes, every change inside
  the modal replaces, closing goes back to the gallery entry (`useAppState.ts`)
- Unknown `c` and `tags` values are dropped on load
- `g`: Selected gradient's colors, dash-separated hex (`667eea-764ba2`)
- `type`, `angle`, `stops`: Selected gradient's type, angle and stop positions
- `a`: Animation ID
- `c`: Category filter
- `q`: Search query
- `colors`, `tags`: Gallery filters (comma-separated)
- `t`: Gallery preview gradient type (linear/radial/conic)
- `s`: Gallery order (`az`; the default, best first, is not written)
- `cf`: Color format, `pm`: Preview mode
- `utm_*` parameters are not state but are preserved across URL rewrites

### Export Pipeline
The export tabs are built in `GradientDetail.tsx`:
1. **CSS** - Property list, or a full rule with keyframes when animated
2. **Tailwind** - Arbitrary-value classes from `src/lib/tailwind-export.ts`
   (literal `#`, spaces as `_`; unit-tested by compiling with Tailwind)
3. **SwiftUI** and **Kotlin** (Jetpack Compose), from `src/lib/native-export.ts`:
   type, angle and stops are honoured; colours always come from the hex stops
4. **AI Agent** - Concise structured description for Claude/ChatGPT

The gallery also offers a CSV download of the current list
(`src/lib/csv-export.ts`). `src/lib/export.ts` is an older pipeline that
nothing imports.

### Component Structure
```
src/
├── components/
│   ├── ui/                  # Minimal shadcn/ui components
│   │   └── button, dialog, popover, sheet
│   ├── Header.tsx           # Wordmark, search, FilterBar (desktop) / MobileFilterSheet
│   ├── Wordmark.tsx         # Molle wordmark; its full stop is the last gradient opened
│   ├── FilterBar.tsx        # Desktop search, hue dots, tags, sort, display menu
│   ├── HueDots.tsx, Choice.tsx  # Colour filter dots; segmented option row
│   ├── MobileFilterSheet.tsx
│   ├── Footer.tsx           # Resource links and attribution
│   ├── GradientCard.tsx     # Swatch: gradient, slide-up label, copy and favorite
│   ├── GradientGallery.tsx  # Virtualized swatch wall, empty state, CSV download
│   ├── GradientDetail.tsx   # Modal: preview, code, animation; settings and contrast aside
│   ├── AnimationPicker.tsx, AnimationGrid.tsx, AnimationSpeedSlider.tsx, AnimationStyles.tsx
│   ├── ShareMenu.tsx, HeartButton.tsx, Toast.tsx
│   ├── ScrollToTop.tsx, ThemeToggle.tsx, GitHubCorner.tsx
│   ├── ErrorBoundary.tsx
│   └── PrivacyPolicy.tsx    # Rendered at /privacy/
├── data/
│   ├── gradients.ts         # 381 gradient presets, one per distinct gradient
│   └── animations.ts        # 8 animation presets, plus "No animation"
├── lib/
│   ├── state.ts             # URL state management
│   ├── gradient-url.ts      # Gradient encode/decode/parse
│   ├── gallery.ts           # Filtering, naming, next/previous preset, nearest matches
│   ├── order.ts             # Display order: hand-picked set, then hue walk; A-Z
│   ├── last-gradient.ts     # Remembers the last gradient opened (wordmark stop)
│   ├── options.ts, animation-style.ts
│   ├── tailwind-export.ts   # Tailwind class generation
│   ├── csv-export.ts        # CSV download
│   ├── color-format.ts      # HEX/RGB/RGBA/HSL/HSLA conversion
│   ├── analytics.ts         # PostHog init and typed events
│   ├── gradient.ts          # Gradient transformation utilities
│   ├── contrast.ts          # WCAG contrast utilities
│   ├── favorites.ts         # localStorage persistence
│   ├── theme.ts, wizard.ts, utils.ts
│   └── export.ts            # Unused legacy export pipeline
├── hooks/
│   ├── useAppState.ts       # Central state management
│   ├── useKeyboard.ts       # Keyboard shortcuts
│   └── useMediaQuery.ts, useTheme.ts, useLocale.ts
├── types.ts                 # TypeScript definitions
├── App.tsx                  # Routing (/privacy) and the gallery page
├── main.tsx                 # Entry point
└── index.css                # Design tokens, swatch and control styles, animations
scripts/generate-brand-assets.ts  # `bun run brand`: favicon, PWA icons, og-image
scripts/generate-marketing.ts     # `bun run marketing`: launch images and screen capture, into marketing/
scripts/site-urls.ts              # The indexable pages; feeds sitemap.xml and IndexNow
scripts/indexnow.ts               # `bun run indexnow`
```

## Key User Stories
- US-1: Browse curated gradients for inspiration
- US-2: Start from gradient, add animation
- US-3: Start from animation, choose colors: select an animation in the
  filter bar and every card previews it (the standalone Animation Studio was
  removed)
- US-4: Fine-tune without overwhelm (presets first)
- US-5: Export usable code immediately (CSS/Tailwind/SwiftUI/Kotlin)
- US-6: AI-friendly export for Claude/ChatGPT
- US-7: Save favorites locally (localStorage)
- US-8: Share via URL

## Code Quality Standards
- Strict TypeScript with noUncheckedIndexedAccess
- Minimal dependencies (3 Radix packages: dialog, popover, slot)
- All exports are immediately usable
- Tailwind exports use actual color values
- WCAG contrast information for accessibility

## Animation Design Guidelines
Animations must ONLY affect the gradient within the container, NOT the container itself.

**ALLOWED (gradient-only):**
- `background-position` changes (shift, wave, flow, sway, drift)
- `background-size` changes (pulse, breathe)

**NOT ALLOWED (affects container):**
- `opacity` - affects entire element
- `transform` - affects container position/size
- `filter` - affects entire element (hue-rotate, brightness, etc.)

Animation previews in the filter bar use a black & white gradient for clear
visibility. In the modal they use the open gradient.

## Design System
Defined in `src/index.css`. Keep to it:
- **Colour**: black, white and greys only (`--background`, `--foreground`,
  `--card`, `--muted`, `--muted-foreground`, `--border`). No accent. The
  gradients are the only colour; the hue dots and the wordmark's full stop
  are gradients too. Dark is true black, light is white.
- **Type**: IBM Plex Mono (400, 500) for everything. Molle only for the
  wordmark. No uppercase labels.
- **Radius**: swatches 2px, controls 3-4px, panels 6-8px. Only dots are round.
- **On a gradient**: text and buttons sit on a solid strip of the page
  surface (`.swatch-label`, `.chip-button`), never straight on the gradient,
  so contrast does not depend on the colours underneath.
- Selected state is solid ink (`aria-pressed="true"`), not a tint.

## Keyboard Shortcuts
- `/` - Focus search (desktop)
- `Esc` - Close the top layer: a menu or fullscreen first, then the modal
- `c` - Copy gradient CSS (modal open)
- `f` - Toggle favorite (modal open)
- `←/→` - Previous / next gradient in the filtered gallery (modal open)
- `Space` - Toggle animation (modal open)

## Commands
```bash
bun run dev          # Development server (port 3000)
bun run build        # tsc -b && vite build
bun run preview      # Preview production build
bun run lint         # ESLint
bun run test         # Vitest unit tests
bun run test:e2e     # Playwright E2E + accessibility
bun run test:e2e:ui  # Playwright with UI
bun run verify       # lint + unit tests + build + a11y/perf audits (tools/)
bun run brand        # Regenerate favicon (svg, png, ico), PWA icons and og-image from the data
bun run marketing    # Regenerate marketing/ (Instagram stills, social.mp4, social.gif); build first, needs ffmpeg
bun run indexnow     # Submit the sitemap URLs to IndexNow (run after a deploy)
bun run deploy       # Manual deploy to GitHub Pages (CI normally does this)
```

## Testing
- Vitest: `src/lib/*.test.ts` (gradient URL codec, contrast, URL state,
  gallery navigation, display order, Tailwind export compiled with the real
  Tailwind) and `src/data/gradients.test.ts` (no duplicate gradients or
  names; the count stated in index.html, the manifest and the README matches
  the data).
- Playwright: `e2e/gradients.spec.ts` (gallery, filters, modal, URL state,
  favorites, keyboard, virtualization, launch regressions) and
  `e2e/accessibility.spec.ts` (axe-core, keyboard, screen-reader checks).
  Chromium only. The config starts `bun run dev` itself.

## Deployment
GitHub Actions workflow in `.github/workflows/deploy.yml`:
- On push to main: lint, unit tests and Playwright must pass, then build and
  deploy to GitHub Pages
- The build emits `privacy/index.html` so `/privacy/` is a real 200 page, and
  `sitemap.xml` from `scripts/site-urls.ts` with the build date as `lastmod`
- `public/404.html` is a static not-found page; the app has no SPA redirect
- After a deploy an optional job runs `bun run indexnow`
- `uptime.yml` checks the live site daily
