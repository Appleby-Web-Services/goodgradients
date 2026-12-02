# Good Gradients

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![GitHub Stars](https://img.shields.io/github/stars/Appleby-Web-Services/goodgradients?style=social)](https://github.com/Appleby-Web-Services/goodgradients)

A library of 381 CSS gradients, each listed once. Animate one, then copy it as CSS, Tailwind, SwiftUI or Kotlin, or as a plain description for an AI agent. Free, no account, works offline.

**[goodgradients.com](https://goodgradients.com)** · **[Report a bug](https://github.com/Appleby-Web-Services/goodgradients/issues/new?template=bug_report.md)** · **[Request a feature](https://github.com/Appleby-Web-Services/goodgradients/issues/new?template=feature_request.md)** · **[Submit a gradient](https://github.com/Appleby-Web-Services/goodgradients/issues/new?template=gradient_submission.md)**

[![The Good Gradients gallery: a wall of gradient swatches](public/og-image.png)](https://goodgradients.com)

Open a gradient to change its type and angle, pick an animation, check text contrast and copy the code:

[![A gradient open in Good Gradients, with its CSS, animation choices and contrast ratios](docs/screenshot-modal.png)](https://goodgradients.com/?g=0f172a-4f46e5-a855f7-ec4899-fcd34d)

---

## Features

- **381 gradients** - One entry per distinct gradient, a hand-picked set first and the rest in hue order (A-Z is a sort option)
- **Live animations** - 8 animation presets (shift, wave, flow, shimmer, sway, drift, pulse, breathe); the copied code runs at the speed you set
- **Multiple Export Formats**
  - CSS (vanilla)
  - Tailwind CSS (with arbitrary values)
  - SwiftUI (linear, radial and angular, with stop positions)
  - Kotlin/Jetpack Compose (linear, radial and sweep brushes)
  - AI Agent descriptions
  - CSV download of the current list
- **Color Format Options** - HEX, RGB, RGBA, HSL, HSLA output
- **Accessibility Info** - WCAG contrast ratios and recommended text colors
- **Favorites** - Save your favorite gradients (stored locally)
- **URL Sharing** - Share any gradient configuration via URL
- **Fullscreen Preview** - The gradient edge to edge, with its name and its CSS
- **Keyboard Shortcuts** - `/` to search, arrow keys to step through gradients, `c` to copy, `f` to favorite
- **PWA Support** - Install as a desktop/mobile app; works offline after the first visit

## Tech Stack

- **Framework**: React 19 + TypeScript (strict mode)
- **Build**: Vite 6
- **Styling**: Tailwind CSS 4
- **Testing**: Vitest (unit) + Playwright (E2E, axe-core accessibility)
- **Deployment**: GitHub Pages (PWA-enabled)

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)

### Installation

```bash
# Clone the repository
git clone https://github.com/Appleby-Web-Services/goodgradients.git
cd goodgradients

# Install dependencies
bun install

# Start development server
bun run dev
```

The app will be available at `http://localhost:3000`.

### Scripts

```bash
bun run dev          # Start development server
bun run build        # Type-check and build for production
bun run preview      # Preview production build
bun run lint         # ESLint
bun run test         # Vitest unit tests
bun run test:e2e     # Playwright E2E + accessibility tests
bun run test:e2e:ui  # Playwright with its UI
bun run verify       # lint + unit tests + build + a11y and perf audits
bun run brand        # Regenerate favicon, PWA icons and og-image from the data
bun run indexnow     # Tell IndexNow search engines the pages changed (after a deploy)
```

## Project Structure

```
src/
├── components/
│   ├── ui/              # Base UI components (button, dialog, etc.)
│   ├── Header.tsx       # Logo, search, filter bar / mobile filter sheet
│   ├── Footer.tsx       # Resource links and attribution
│   ├── GradientCard.tsx # Gallery card
│   ├── GradientGallery.tsx  # Virtualized grid
│   └── GradientDetail.tsx   # Modal with previews and exports
├── data/
│   ├── gradients.ts     # Gradient definitions
│   └── animations.ts    # Animation presets
├── lib/
│   ├── gradient-url.ts  # Gradient encoding/decoding
│   ├── state.ts         # URL <-> app state
│   ├── gallery.ts       # Filtering, naming, next/previous
│   ├── tailwind-export.ts  # Tailwind class generation
│   ├── analytics.ts     # PostHog (lazy) and typed events
│   ├── contrast.ts      # WCAG contrast utilities
│   ├── color-format.ts  # Color format conversion
│   └── favorites.ts     # localStorage persistence
├── hooks/
│   ├── useAppState.ts   # Central state management
│   └── useKeyboard.ts   # Keyboard shortcuts
└── types.ts             # TypeScript definitions
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `Esc` | Close modal |
| `←` `→` | Previous / next gradient (modal open) |
| `c` | Copy gradient CSS (modal open) |
| `f` | Toggle favorite (modal open) |
| `Space` | Toggle animation (modal open) |

## Contributing

New gradients, bug fixes, documentation and feature ideas are all welcome. The [Contributing Guide](CONTRIBUTING.md) covers the setup and the pull request process.

### Quick Links

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

### Adding New Gradients

Gradients are defined in `src/data/gradients.ts`. See our [gradient submission template](https://github.com/Appleby-Web-Services/goodgradients/issues/new?template=gradient_submission.md) or check the [Contributing Guide](CONTRIBUTING.md#adding-gradients) for the format.

## Running Tests

```bash
# Unit tests (Vitest)
bun run test

# E2E and accessibility tests (Playwright, starts the dev server itself)
bun run test:e2e

# Run a specific E2E file
bunx playwright test e2e/gradients.spec.ts
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

Copyright (c) 2025 Appleby Web Services Ltd.

## Acknowledgments

- Gradient inspiration from various design resources
- Built with [Radix UI](https://www.radix-ui.com/) primitives
- Icons from [Lucide](https://lucide.dev/)

---

<p align="center">
  Made by <a href="https://github.com/applebya">Andrew Appleby</a>, Appleby Web Services Ltd.
</p>
