import { useEffect } from "react";
import { ChevronLeft } from "./icons";

export function PrivacyPolicy() {
  /* The built privacy/index.html carries this title already; this covers the
     routes that are served the main index.html (dev, the service worker's
     navigation fallback, the 404 redirect). */
  useEffect(() => {
    const previous = document.title;
    document.title = "Privacy Policy - Good Gradients";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <a
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Good Gradients
        </a>

        <h1 className="text-3xl font-medium text-foreground mb-8">Privacy Policy</h1>

        <div className="space-y-6 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">Overview</h2>
            <p>
              Good Gradients is a free, open-source library of CSS gradients.
              I'm Andrew Appleby. I made it and I keep it running. This page
              lists what the site collects and what stays in your browser.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              Data I Collect
            </h2>
            <p className="mb-3">
              <strong className="text-foreground">Analytics:</strong> I use{" "}
              <a
                href="https://posthog.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-2 hover:no-underline"
              >
                PostHog
              </a>{" "}
              to see how the site is used. It records:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Pages visited</li>
              <li>
                Features used (e.g., copying gradients, applying animations)
              </li>
              <li>
                What you type in the search box (the first 64 characters, sent
                once you stop typing)
              </li>
              <li>General browser and device information</li>
              <li>Approximate geographic region</li>
            </ul>
            <p className="mt-3">
              None of it is tied to a name, an email address or an account, so
              I can't tell who you are from it.
            </p>
            <p className="mt-3">
              <strong className="text-foreground">Visit counts:</strong>{" "}
              Cloudflare Web Analytics counts page views and how fast pages
              load. It sets no cookies and doesn't follow you between sites.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              Local Storage
            </h2>
            <p className="mb-3">
              The site keeps three things in your browser's localStorage. They
              stay on your device; the site sends none of them to a server.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>
                <strong className="text-foreground">Favorites:</strong> Your
                saved gradient selections
              </li>
              <li>
                <strong className="text-foreground">Theme:</strong> Whether you
                picked light or dark
              </li>
              <li>
                <strong className="text-foreground">Last gradient:</strong> The
                colors of the last gradient you opened, which tint the full
                stop in the logo
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              No Account Required
            </h2>
            <p>
              You don't need an account. I don't collect email addresses,
              passwords or any other personal information.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              Third-Party Services
            </h2>
            <p>I use three outside services:</p>
            <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
              <li>
                <strong className="text-foreground">GitHub Pages</strong> for
                hosting
              </li>
              <li>
                <strong className="text-foreground">PostHog</strong> for
                anonymous analytics
              </li>
              <li>
                <strong className="text-foreground">Cloudflare Web Analytics</strong>{" "}
                for cookieless visit counts
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              Accessibility Disclaimer
            </h2>
            <p className="mb-3">
              Good Gradients shows WCAG contrast ratios as estimates. It works
              them out from the average color of the gradient, and they are for
              information only.
            </p>
            <p className="mb-3">
              <strong className="text-foreground">Important:</strong> A
              gradient changes color from one point to the next, so the real
              contrast ratio differs across it. The numbers shown are
              approximations. Don't rely on them for accessibility compliance.
            </p>
            <p>
              I make no warranty or guarantee that the accessibility
              calculations are accurate. You are responsible for checking that
              your designs meet the accessibility standards that apply to you.
              Neither I nor the project's contributors are liable for claims
              that arise from using these estimates.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">
              Open Source
            </h2>
            <p>
              Good Gradients is open source. You can read all of the code on{" "}
              <a
                href="https://github.com/Appleby-Web-Services/goodgradients"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-2 hover:no-underline"
              >
                GitHub
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-lg font-medium text-foreground mb-3">Contact</h2>
            <p>
              Questions about this policy? Open an issue on{" "}
              <a
                href="https://github.com/Appleby-Web-Services/goodgradients/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-2 hover:no-underline"
              >
                GitHub
              </a>
              .
            </p>
          </section>

          <section className="pt-4 border-t border-border">
            <p className="text-muted-foreground text-xs">
              Last updated: December 2026
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
