import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon?: LucideIcon;
  error?: string;
  trailing?: ReactNode;
  prefixText?: string;
  compact?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    icon: Icon,
    error,
    trailing,
    prefixText,
    compact,
    className = "",
    ...props
  },
  ref,
) {
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <label
        htmlFor={id}
        className={`block text-slate-700 dark:text-slate-300 ${compact ? "text-xs font-semibold" : "text-sm font-medium"}`}
      >
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500"
          />
        )}
        {prefixText && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-px left-px flex w-12 select-none items-center justify-center rounded-l-xl border-r border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-slate-500 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-400"
          >
            {prefixText}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={[
            "w-full rounded-xl border border-slate-300 bg-white py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-200",
            "focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30",
            "aria-invalid:border-red-400 disabled:cursor-not-allowed disabled:opacity-60",
            "dark:border-teal-800 dark:bg-teal-900/40 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/30 dark:aria-invalid:border-red-600",
            prefixText ? "pl-14 " : Icon ? "pl-9" : "pl-3",
            trailing ? "pr-10" : "pr-3",
            className,
          ].join(" ")}
          {...props}
        />
        {trailing}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="text-xs text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
});
