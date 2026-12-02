import { useSyncExternalStore } from "react";
import {
  DEFAULT_STOP_GRADIENT,
  getLastGradientCSS,
  subscribeLastGradient,
} from "@/lib/last-gradient";
import { cn } from "@/lib/utils";

/*
  The wordmark: Molle, in solid ink. It used to be filled with a looping
  seven-colour gradient, which made the logo the loudest thing on a page of
  gradients. The only colour left is the full stop, which takes the last
  gradient you opened.
*/
export function Wordmark({ className }: { className?: string }) {
  const stop = useSyncExternalStore(
    subscribeLastGradient,
    getLastGradientCSS,
    () => DEFAULT_STOP_GRADIENT,
  );

  return (
    <span className={cn("wordmark", className)}>
      GoodGradients
      <span
        className="wordmark-stop"
        style={{ background: stop }}
        aria-hidden="true"
      />
    </span>
  );
}
