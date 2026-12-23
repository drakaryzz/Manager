import { useCallback, useEffect, useState } from "react";
import type { Workshop } from "@/types/workshop";

const WORKSHOP_STORAGE_KEY = "workshop_manager_workshop_v1";

// Valores iniciales hasta que el administrador configure su taller
export const DEFAULT_WORKSHOP: Workshop = {
  name: "Taller Central",
  address: "Av. del Trabajo 125",
  hourlyRate: 25,
};

// Comprueba que un dato guardado tenga la estructura de un taller válido
function isValidWorkshop(value: unknown): value is Workshop {
  if (typeof value !== "object" || value === null) return false;
  const w = value as Record<string, unknown>;
  return (
    typeof w.name === "string" &&
    w.name.trim().length > 0 &&
    typeof w.address === "string" &&
    typeof w.hourlyRate === "number" &&
    Number.isFinite(w.hourlyRate) &&
    w.hourlyRate > 0
  );
}

// Lee el taller guardado; si no hay o está dañado, usa los valores iniciales
function loadWorkshopFromStorage(): Workshop {
  try {
    const raw = window.localStorage.getItem(WORKSHOP_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WORKSHOP };

    const parsed: unknown = JSON.parse(raw);
    return isValidWorkshop(parsed) ? parsed : { ...DEFAULT_WORKSHOP };
  } catch {
    return { ...DEFAULT_WORKSHOP };
  }
}

// Hook que gestiona los datos del taller y su persistencia en localStorage
export function useWorkshop() {
  const [workshop, setWorkshop] = useState<Workshop>(() =>
    loadWorkshopFromStorage(),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        WORKSHOP_STORAGE_KEY,
        JSON.stringify(workshop),
      );
    } catch {
      // Si localStorage falla, el estado en memoria sigue funcionando
    }
  }, [workshop]);

  const updateWorkshop = useCallback((data: Workshop) => {
    setWorkshop({
      name: data.name.trim(),
      address: data.address.trim(),
      hourlyRate: data.hourlyRate,
    });
  }, []);

  return { workshop, updateWorkshop };
}
