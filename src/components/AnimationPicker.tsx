import { Zap, ChevronDown } from "./icons";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { AnimationSpeedSlider } from "./AnimationSpeedSlider";
import { AnimationGrid } from "./AnimationGrid";
import { cn } from "@/lib/utils";
import { getAnimationById } from "@/data/animations";

interface AnimationPickerProps {
  selectedAnimationId: string | null;
  animationSpeed: number;
  onAnimationChange: (id: string | null) => void;
  onSpeedChange: (speed: number) => void;
}

export function AnimationPicker({
  selectedAnimationId,
  animationSpeed,
  onAnimationChange,
  onSpeedChange,
}: AnimationPickerProps) {
  const selectedAnimation = selectedAnimationId
    ? getAnimationById(selectedAnimationId)
    : undefined;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="text-control"
          data-on={!!selectedAnimationId}
          aria-label="Select animation"
        >
          <Zap
            className={cn("h-3.5 w-3.5", selectedAnimationId && "fill-current")}
          />
          {selectedAnimation?.name ?? "Animate"}
          <ChevronDown className="h-3 w-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="end">
        <AnimationGrid
          selectedAnimationId={selectedAnimationId}
          animationSpeed={animationSpeed}
          onSelect={onAnimationChange}
          className="grid-cols-3"
        />

        {/* Speed slider - only show when animation is selected */}
        {selectedAnimationId && (
          <div className="mt-3 border-t border-border pt-3">
            <AnimationSpeedSlider
              speed={animationSpeed}
              onChange={onSpeedChange}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
