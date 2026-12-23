import { useCallback, useState } from "react";

export type SortDirection = "asc" | "desc";

export interface SortState<K extends string> {
  column: K | null;
  direction: SortDirection | null;
}

export function cycleSort<K extends string>(
  prev: SortState<K>,
  column: K,
): SortState<K> {
  if (prev.column !== column) return { column, direction: "desc" };
  if (prev.direction === "desc") return { column, direction: "asc" };
  return { column: null, direction: null };
}

export function applySort<T, K extends string>(
  items: T[],
  sort: SortState<K>,
  comparators: Record<K, (a: T, b: T) => number>,
): T[] {
  const { column, direction } = sort;
  if (!column || !direction) return items;
  const compare = comparators[column];
  const factor = direction === "desc" ? -1 : 1;
  return [...items].sort((a, b) => compare(a, b) * factor);
}

// initialSort es opcional: permite abrir la tabla ya ordenada (p. ej. desde el dashboard)
export function useTableSort<K extends string>(
  initialSort?: SortState<K> | null,
) {
  const [sort, setSort] = useState<SortState<K>>(
    initialSort ?? { column: null, direction: null },
  );

  const cycle = useCallback((column: K) => {
    setSort((prev) => cycleSort(prev, column));
  }, []);

  const reset = useCallback(() => {
    setSort({ column: null, direction: null });
  }, []);

  return { sort, cycle, reset };
}
