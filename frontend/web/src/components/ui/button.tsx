import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer tracking-tight",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-slate-800 to-slate-950 text-white shadow-sm shadow-slate-900/20 hover:from-slate-700 hover:to-slate-900 border border-slate-700/60 active:scale-[0.98] focus-visible:ring-slate-900",
        primary:
          "bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 hover:brightness-105 active:scale-[0.98] border border-blue-400/20 focus-visible:ring-blue-600",
        emerald:
          "bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 hover:brightness-105 active:scale-[0.98] border border-emerald-400/20 focus-visible:ring-emerald-600",
        destructive:
          "bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/20 hover:shadow-lg hover:shadow-rose-500/30 active:scale-[0.98] focus-visible:ring-rose-600",
        outline:
          "border border-slate-200/90 bg-white/95 text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 active:scale-[0.98] focus-visible:ring-slate-300",
        secondary:
          "bg-slate-100 text-slate-800 border border-slate-200/60 shadow-2xs hover:bg-slate-200/80 hover:text-slate-900 active:scale-[0.98] focus-visible:ring-slate-400",
        ghost:
          "text-slate-700 hover:bg-slate-100/90 hover:text-slate-900 active:scale-[0.98] focus-visible:ring-slate-400",
        link:
          "text-blue-600 underline-offset-4 hover:underline p-0 h-auto font-medium hover:text-blue-700",
        glow:
          "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/40 active:scale-[0.98] border border-indigo-400/30 focus-visible:ring-indigo-500",
      },
      size: {
        default: "h-11 px-5 rounded-xl text-sm font-semibold",
        sm: "h-9 px-4 rounded-lg text-xs font-semibold",
        lg: "h-12 px-7 rounded-xl text-sm font-bold shadow-md",
        pill: "h-11 px-6 rounded-2xl text-sm font-bold shadow-sm",
        "pill-sm": "h-8.5 px-4 rounded-xl text-xs font-semibold shadow-xs",
        icon: "h-10 w-10 p-0 rounded-xl flex items-center justify-center shrink-0",
        "icon-sm": "h-8.5 w-8.5 p-0 rounded-lg flex items-center justify-center shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "ref" | "children">,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  children?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: disabled || isLoading ? 1 : 1.02, y: disabled || isLoading ? 0 : -1 }}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98, y: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 28 }}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1.5 shrink-0" />
        )}
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
