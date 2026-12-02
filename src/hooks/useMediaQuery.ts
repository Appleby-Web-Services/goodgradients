import { useCallback, useSyncExternalStore } from 'react';

/**
 * Hook that returns true if the media query matches.
 *
 * A media query is an external store, so it is read with
 * useSyncExternalStore rather than mirrored into state from an effect: the
 * value is correct on the first render and there is no extra render to
 * "set the initial value".
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onChange);
      return () => mediaQuery.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    // SSR-safe: no viewport on the server
    () => false,
  );
}

/**
 * Convenience hook for mobile detection
 * Returns true if viewport is less than 640px (Tailwind's sm breakpoint)
 */
export function useIsMobile(): boolean {
  return useMediaQuery('(max-width: 639px)');
}

/**
 * True when the visitor has asked their system for less motion. Animations
 * that start on their own (the swatch wall, the animation thumbnails) stay
 * still; the open gradient's preview still plays the one they pick.
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
