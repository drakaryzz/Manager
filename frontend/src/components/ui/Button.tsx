import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  teal: "bg-teal-700 font-semibold text-white hover:bg-teal-800 focus:ring-teal-500/50 dark:bg-teal-600 dark:hover:bg-teal-500",
  primary:
    "bg-amber-500 font-semibold text-slate-950 hover:bg-amber-400 focus:ring-amber-500/50",
  submit:
    "bg-slate-900 font-medium text-white hover:bg-slate-800 focus:ring-slate-400 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus:ring-amber-400/60",
  secondary:
    "border border-slate-300 bg-white font-medium text-slate-700 hover:bg-slate-50 focus:ring-slate-300 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700",
  danger:
    "border border-red-200 bg-red-50 font-medium text-red-700 hover:bg-red-100 focus:ring-red-300 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60 dark:focus:ring-red-800",
  dangerSolid:
    "bg-red-600 font-semibold text-white hover:bg-red-700 focus:ring-red-400",
};

const SIZES = {
  sm: "gap-1 rounded-lg px-2.5 py-1.5 text-xs",
  md: "gap-2 rounded-xl px-4 py-2 text-sm",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  isLoading?: boolean;
  loadingText?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      loadingText,
      type = "button",
      disabled,
      className = "",
      children,
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={[
          "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-200",
          "cursor-pointer focus:outline-none focus:ring-2",
          "disabled:cursor-not-allowed disabled:opacity-70",
          "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
          SIZES[size],
          VARIANTS[variant],
          className,
        ].join(" ")}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{loadingText ?? children}</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  },
);
