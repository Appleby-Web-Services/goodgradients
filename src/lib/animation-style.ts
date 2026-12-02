import type { Animation } from "@/types";

/* Turn an animation preset's CSS declarations into inline styles. */
export function parseAnimationStyle(
  animation: Animation | undefined,
): React.CSSProperties {
  if (!animation || !animation.property) return {};
  const animValue = animation.property.match(/animation:\s*([^;]+);?/)?.[1];
  const bgSize = animation.property.match(/background-size:\s*([^;]+);?/)?.[1];
  return {
    ...(bgSize ? { backgroundSize: bgSize } : {}),
    ...(animValue ? { animation: animValue } : {}),
  };
}
