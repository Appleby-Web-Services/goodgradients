import { COLOR_OPTIONS } from "@/lib/wizard";
import { useColorSpelling } from "@/hooks/useLocale";
import type { WizardColor } from "@/types";

interface HueDotsProps {
  colors: WizardColor[];
  onToggleColor: (color: WizardColor) => void;
}

/*
  The colour filter as a row of dots, in wheel order. It replaced a dropdown:
  eight options do not need hiding behind a click, and the dots are the one
  place the header is allowed any colour. Selecting several narrows the wall
  to gradients that contain all of them.
*/
export function HueDots({ colors, onToggleColor }: HueDotsProps) {
  const spelling = useColorSpelling();
  return (
    <div
      role="group"
      aria-label={`Filter by ${spelling.color}`}
      className="flex items-center gap-2"
    >
      {COLOR_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className="hue-dot"
          style={{ background: opt.previewGradient }}
          aria-label={opt.label}
          aria-pressed={colors.includes(opt.value)}
          title={opt.label}
          onClick={() => onToggleColor(opt.value)}
        />
      ))}
    </div>
  );
}
