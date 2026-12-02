import { Wordmark } from "./Wordmark";
import { gradients } from "@/data/gradients";

const REPO = "https://github.com/Appleby-Web-Services/goodgradients";

const ELSEWHERE = [
  {
    href: "https://developer.mozilla.org/en-US/docs/Web/CSS/gradient",
    label: "MDN on CSS gradients",
  },
  { href: "https://cssgradient.io/", label: "cssgradient.io" },
  { href: "https://uigradients.com/", label: "uiGradients" },
  { href: "https://webgradients.com/", label: "WebGradients" },
];

const linkClass =
  "text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";

export function Footer() {
  return (
    /* Bottom padding clears the fixed theme toggle and scroll-to-top stack,
       which otherwise sits on the last line of the footer once the page is
       scrolled to the end. */
    <footer className="px-3 pb-28 pt-12 text-xs sm:pt-16">
      <div className="grid max-w-5xl grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
        <div className="col-span-2">
          <Wordmark className="text-[26px]" />
          <p className="mt-4 max-w-[52ch] leading-relaxed text-muted-foreground">
            {gradients.length} CSS gradients, each listed once. Pick one,
            animate it if you want, and copy it as CSS, Tailwind, SwiftUI or
            Kotlin. It is free, there is no account, and it works offline.
          </p>
          <p className="mt-3 max-w-[52ch] leading-relaxed text-muted-foreground">
            Press / to search. With a gradient open, the arrow keys step
            through the rest and C copies the CSS.
          </p>
        </div>

        <div>
          <h2 className="text-foreground">Other good gradient sites</h2>
          <ul className="mt-3 space-y-2">
            {ELSEWHERE.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-foreground">This one</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <a
                href={REPO}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Source on GitHub
              </a>
            </li>
            <li>
              <a
                href={`${REPO}/issues/new/choose`}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Report a bug or suggest a gradient
              </a>
            </li>
            <li>
              <a href="/privacy/" className={linkClass}>
                Privacy
              </a>
            </li>
          </ul>
        </div>
      </div>

      <p className="mt-12 text-muted-foreground">
        I made this and I keep it running. MIT licensed.{" "}
        <a
          href="https://github.com/applebya"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Andrew Appleby
        </a>
      </p>
    </footer>
  );
}
