import type { ButtonHTMLAttributes } from "react";

const TONES = {
  neutral:
    "text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:ring-amber-500/40 dark:text-slate-500 dark:hover:bg-teal-900/60 dark:hover:text-slate-300",
  danger:
    "text-red-500 hover:bg-red-50 hover:text-red-700 focus:ring-red-300 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300 dark:focus:ring-red-800",
};

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  tone?: keyof typeof TONES;
}

export function IconButton({
  tone = "neutral",
  className = "",
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-lg p-1.5 transition-colors duration-200 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
