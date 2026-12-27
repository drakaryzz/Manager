import { SortIcon } from "./SortIcon";
import type { SortDirection } from "@/lib/tableSort";

interface SortableHeaderProps {
  label: string;
  columnName: string;
  descState: string;
  ascState: string;
  direction: SortDirection | null;
  onClick: () => void;
}

export function SortableHeader({
  label,
  columnName,
  descState,
  ascState,
  direction,
  onClick,
}: SortableHeaderProps) {
  const ariaLabel = `Ordenar por ${columnName} (actualmente ${
    direction === null
      ? "sin ordenar"
      : direction === "desc"
        ? descState
        : ascState
  })`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={[
        "group inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 whitespace-nowrap",
        "uppercase tracking-wider",
        "transition-colors duration-200",
        "focus:outline-none focus:ring-2 focus:ring-amber-500/40",
        "cursor-pointer",
        direction !== null
          ? "text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
          : "hover:text-slate-700 dark:hover:text-white",
      ].join(" ")}
    >
      <span>{label}</span>
      <span className="inline-flex transition-transform duration-150 group-active:scale-90">
        <SortIcon direction={direction} />
      </span>
    </button>
  );
}
