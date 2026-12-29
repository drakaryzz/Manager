import { useState } from "react";

// Vuelve a la página 1 cuando cambia resetKey (filtros, búsqueda u orden)
export function usePagination<T>(items: T[], resetKey: string, pageSize = 20) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(state.key === resetKey ? state.page : 1, pageCount);

  if (state.key !== resetKey) setState({ page: 1, key: resetKey });

  return {
    page,
    pageCount,
    pageItems: items.slice((page - 1) * pageSize, page * pageSize),
    setPage: (next: number) => setState({ page: next, key: resetKey }),
  };
}
