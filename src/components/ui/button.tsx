import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

// Inlined CVA - variant classes mapped directly
const baseStyles =
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

/* `default` is the one loud button: solid ink. Its selected state is the
   same thing, so a pressed toggle and a primary action read alike. */
const variantStyles = {
  default: "bg-foreground text-background hover:opacity-85",
  secondary: "bg-muted text-foreground hover:bg-border",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  outline:
    "border border-border bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
} as const;

const sizeStyles = {
  default: "h-9 px-4",
  sm: "h-8 px-3 text-xs",
  lg: "h-11 px-6",
  icon: "h-9 w-9",
  "icon-sm": "h-8 w-8",
  "icon-xs": "h-5 w-5",
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(
          baseStyles,
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button };
