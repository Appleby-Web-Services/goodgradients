import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show button after scrolling down 400px
      setIsVisible(window.scrollY > 400);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    // Try smooth scroll first
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Fallback: if still not at top after animation time, force it
    setTimeout(() => {
      if (window.scrollY > 10) {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    }, 500);
  };

  return (
    <Button
      size="icon"
      variant="secondary"
      className={cn(
        /* Stacked directly above the theme toggle (bottom-4 right-4, 40px):
           same centre line, 16px gap. They used to share the corner and
           overlap by 32px. */
        "fixed bottom-[4.5rem] right-3 z-40 h-12 w-12 rounded-full shadow-lg",
        "bg-neutral-800 hover:bg-neutral-700 border border-neutral-700",
        "transition-all duration-200",
        isVisible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-4 pointer-events-none",
      )}
      onClick={scrollToTop}
      aria-label="Scroll to top"
    >
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M5 10l7-7m0 0l7 7m-7-7v18"
        />
      </svg>
    </Button>
  );
}
