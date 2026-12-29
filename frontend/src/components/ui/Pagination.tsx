import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Paginación"
      className="flex items-center justify-end gap-3"
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        Anterior
      </Button>
      <span
        aria-live="polite"
        className="text-xs text-slate-500 dark:text-slate-400"
      >
        Página {page} de {pageCount}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={page === pageCount}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
        <ChevronRight className="h-3.5 w-3.5" />
      </Button>
    </nav>
  );
}
