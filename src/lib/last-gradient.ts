import { decodeGradient, gradientToCSS } from "./gradient-url";

/*
  The last gradient opened, remembered so the wordmark's full stop can wear
  it. Stored as the app's own encoded definition and decoded on the way out,
  so whatever is sitting in localStorage can only ever become a gradient this
  code built, never arbitrary CSS.
*/
const KEY = "goodgradients-last-gradient";

/* Sunset Boulevard. What the stop shows before anything has been opened, and
   in the static icons and social image. */
export const DEFAULT_STOP_GRADIENT =
  "linear-gradient(135deg, #FCD34D 0%, #F97316 50%, #EC4899 100%)";

const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function subscribeLastGradient(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** CSS for the remembered gradient, or the default. */
export function getLastGradientCSS(): string {
  const encoded = read();
  const def = encoded ? decodeGradient(encoded) : null;
  return def ? gradientToCSS(def) : DEFAULT_STOP_GRADIENT;
}

export function rememberGradient(encoded: string): void {
  if (read() === encoded) return;
  try {
    localStorage.setItem(KEY, encoded);
  } catch {
    // Private mode or a full quota: the stop keeps its current colour.
  }
  listeners.forEach((notify) => notify());
}
