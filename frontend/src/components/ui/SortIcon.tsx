import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { SortDirection } from "@/lib/tableSort";

interface SortIconProps {
  direction: SortDirection | null;
}

export function SortIcon({ direction }: SortIconProps) {
  return (
    <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
      <ChevronsUpDown
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          direction === null ? "opacity-40 scale-100" : "opacity-0 scale-50"
        }`}
      />
      <ArrowDown
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          direction === "desc" ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
      />
      <ArrowUp
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          direction === "asc" ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
      />
    </span>
  );
}
