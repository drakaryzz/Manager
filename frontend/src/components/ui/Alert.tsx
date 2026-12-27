import type { ReactNode } from "react";

type AlertTone = "error" | "success" | "warning" | "info";

interface AlertProps {
  children: ReactNode;
  action?: ReactNode;
  tone?: AlertTone;
}

const TONE_CLASSES: Record<AlertTone, string> = {
  error:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
  warning:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
  info: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300",
};

export function Alert({ children, action, tone = "error" }: AlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors duration-200 ${TONE_CLASSES[tone]}`}
    >
      <span>{children}</span>
      {action}
    </div>
  );
}
