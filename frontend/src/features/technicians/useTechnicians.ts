import { useCallback, useEffect, useState } from "react";
import type { Technician } from "@/types/technician.ts";
import { createTechnicianRequest, listTechnicians } from "./techniciansService";

export function useTechnicians() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listTechnicians()
      .then((list) => {
        if (!cancelled) setTechnicians(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los técnicos.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  // Crea un técnico contra el backend. Devuelve mensaje de error o null.
  const createTechnician = useCallback(
    async (newTechnician: Technician): Promise<string | null> => {
      try {
        const created = await createTechnicianRequest(newTechnician);
        setTechnicians((prev) => [...prev, created]);
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo crear el técnico.";
      }
    },
    [],
  );

  // TODO(backend): cuando exista endpoint de activar/desactivar,
  // reemplazar la mutación local por la llamada correspondiente.
  const toggleTechnicianActive = useCallback((id: string) => {
    setTechnicians((prev) =>
      prev.map((tech) =>
        tech.id === id ? { ...tech, active: !tech.active } : tech,
      ),
    );
  }, []);

  // TODO(backend): cuando exista DELETE /technicians/{id},
  // reemplazar la mutación local por la llamada correspondiente.
  const deleteTechnician = useCallback((id: string) => {
    setTechnicians((prev) => prev.filter((tech) => tech.id !== id));
  }, []);

  return {
    technicians,
    loading,
    error,
    refetch,
    createTechnician,
    toggleTechnicianActive,
    deleteTechnician,
  };
}
