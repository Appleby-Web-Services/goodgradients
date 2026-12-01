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
- `g`: Selected gradient's colors, dash-separated hex (`667eea-764ba2`)
- `type`, `angle`, `stops`: Selected gradient's type, angle and stop positions
- `a`: Animation ID
- `c`: Category filter
- `q`: Search query
- `colors`, `tags`: Gallery filters (comma-separated)
- `t`: Gallery preview gradient type (linear/radial/conic)
- `cf`: Color format, `pm`: Preview mode
- `utm_*` parameters are not state but are preserved across URL rewrites

### Export Pipeline
The export tabs are built in `GradientDetail.tsx`:
1. **CSS** - Property list, or a full rule with keyframes when animated
2. **Tailwind** - Arbitrary-value classes from `src/lib/tailwind-export.ts`
   (literal `#`, spaces as `_`; unit-tested by compiling with Tailwind)
3. **SwiftUI** and **Kotlin** (Jetpack Compose)
4. **AI Agent** - Concise structured description for Claude/ChatGPT

The gallery also offers a CSV download of the current list
(`src/lib/csv-export.ts`). `src/lib/export.ts` is an older pipeline that
nothing imports.

### Component Structure
```
src/
├── components/
│   ├── ui/                  # Minimal shadcn/ui components
│   │   └── badge, button, dialog, popover, sheet, tooltip
│   ├── Header.tsx           # Logo, search, FilterBar (desktop) / MobileFilterSheet
│   ├── FilterBar.tsx        # Desktop search and filters
│   ├── MobileFilterSheet.tsx
│   ├── Footer.tsx           # Resource links and attribution
│   ├── GradientCard.tsx     # Gallery card with actions
│   ├── GradientGallery.tsx  # Virtualized grid, CSV download
│   ├── GradientDetail.tsx   # Modal: previews, settings, animation, export tabs
│   ├── AnimationPicker.tsx, AnimationSpeedSlider.tsx, AnimationStyles.tsx
│   ├── ShareMenu.tsx, HeartButton.tsx, Toast.tsx
│   ├── ScrollToTop.tsx, ThemeToggle.tsx, GitHubCorner.tsx
│   ├── SplashScreen.tsx, ErrorBoundary.tsx
│   └── PrivacyPolicy.tsx    # Rendered at /privacy/
├── data/
│   ├── gradients.ts         # 560 gradient presets (381 distinct color sets)
│   └── animations.ts        # 8 animation presets, plus "No animation"
├── lib/
│   ├── state.ts             # URL state management
│   ├── gradient-url.ts      # Gradient encode/decode/parse
│   ├── gallery.ts           # Filtering, naming, next/previous preset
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
└── index.css                # Tailwind base + animations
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
- Minimal dependencies (4 Radix packages: dialog, popover, slot, tooltip)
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

Animation previews use black & white gradients for clear visibility.

## Keyboard Shortcuts
- `/` - Focus search (desktop)
- `Esc` - Close modal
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
bun run deploy       # Manual deploy to GitHub Pages (CI normally does this)
```

## Testing
- Vitest: `src/lib/*.test.ts` (gradient URL codec, contrast, URL state,
  gallery navigation, Tailwind export compiled with the real Tailwind).
- Playwright: `e2e/gradients.spec.ts` (gallery, filters, modal, URL state,
  favorites, keyboard, virtualization, launch regressions) and
  `e2e/accessibility.spec.ts` (axe-core, keyboard, screen-reader checks).
  Chromium only. The config starts `bun run dev` itself.

## Deployment
GitHub Actions workflow in `.github/workflows/deploy.yml`:
- On push to main: lint, unit tests and Playwright must pass, then build and
  deploy to GitHub Pages
- The build emits `privacy/index.html` so `/privacy/` is a real 200 page
- `uptime.yml` checks the live site daily
