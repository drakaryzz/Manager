import { useCallback, useEffect, useState } from "react";
import type { Technician } from "@/types/technician.ts";
import {
  createTechnicianRequest,
  deleteTechnicianRequest,
  listTechnicians,
  updateTechnicianRequest,
} from "./techniciansService";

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

  const updateTechnician = useCallback(
    async (updated: Technician): Promise<string | null> => {
      try {
        const saved = await updateTechnicianRequest(updated);
        setTechnicians((prev) =>
          prev.map((tech) => (tech.id === saved.id ? saved : tech)),
        );
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo actualizar el técnico.";
      }
    },
    [],
  );

  const toggleTechnicianActive = useCallback(
    (technician: Technician) =>
      updateTechnician({ ...technician, active: !technician.active }),
    [updateTechnician],
  );

  const deleteTechnician = useCallback(
    async (id: string): Promise<string | null> => {
      try {
        await deleteTechnicianRequest(id);
        setTechnicians((prev) => prev.filter((tech) => tech.id !== id));
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo eliminar el técnico.";
      }
    },
    [],
  );

  return {
    technicians,
    loading,
    error,
    refetch,
    createTechnician,
    updateTechnician,
    toggleTechnicianActive,
    deleteTechnician,
  };
}
