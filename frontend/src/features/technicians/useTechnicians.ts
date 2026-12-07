import { useCallback, useEffect, useState } from "react";
import type { Technician } from "@/types/technician.ts";

const TECHNICIANS_STORAGE_KEY = "workshop_manager_technicians_v2";

// Técnicos iniciales para probar el CRUD y el estado activo sin backend
const INITIAL_TECHNICIANS: Technician[] = [
  {
    id: "TEC-001",
    name: "Carlos",
    lastName: "Mendoza",
    specialty: "Mecánica",
    active: true,
    maxWeeklyHours: 40,
  },
  {
    id: "TEC-002",
    name: "Elena",
    lastName: "Soto",
    specialty: "Eléctrica",
    active: true,
    maxWeeklyHours: 40,
  },
  {
    id: "TEC-003",
    name: "Diego",
    lastName: "Herrera",
    specialty: "General",
    active: false,
    maxWeeklyHours: 35,
  },
];

// Copia la lista para que los datos iniciales nunca se modifiquen por referencia
function cloneTechnicians(list: Technician[]): Technician[] {
  return list.map((t) => ({ ...t }));
}

// Comprueba que un dato guardado tenga la estructura de un técnico válido
function isValidTechnician(value: unknown): value is Technician {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    t.id.trim().length > 0 &&
    typeof t.name === "string" &&
    typeof t.lastName === "string" &&
    typeof t.specialty === "string" &&
    typeof t.active === "boolean" &&
    typeof t.maxWeeklyHours === "number" &&
    Number.isFinite(t.maxWeeklyHours) &&
    t.maxWeeklyHours > 0
  );
}

// Lee los técnicos guardados; si no hay o están dañados, usa los iniciales
function loadTechniciansFromStorage(): Technician[] {
  try {
    const raw = window.localStorage.getItem(TECHNICIANS_STORAGE_KEY);
    if (!raw) return cloneTechnicians(INITIAL_TECHNICIANS);

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidTechnician)) {
      return cloneTechnicians(INITIAL_TECHNICIANS);
    }
    return parsed;
  } catch {
    return cloneTechnicians(INITIAL_TECHNICIANS);
  }
}

// Hook que gestiona el estado de los técnicos y su persistencia en localStorage
export function useTechnicians() {
  const [technicians, setTechnicians] = useState<Technician[]>(() =>
    loadTechniciansFromStorage(),
  );

  // Guarda la lista cada vez que cambia
  useEffect(() => {
    try {
      window.localStorage.setItem(
        TECHNICIANS_STORAGE_KEY,
        JSON.stringify(technicians),
      );
    } catch {
      // localStorage puede fallar (cuota llena, modo privado, almacenamiento
      // deshabilitado). El estado en memoria sigue funcionando.
    }
  }, [technicians]);

  // Crea un técnico. Devuelve un mensaje de error, o null si todo salió bien
  const createTechnician = useCallback(
    (newTechnician: Technician): string | null => {
      const cleanId = newTechnician.id.trim();
      if (!cleanId) return "El ID no puede estar vacío.";

      const isDuplicate = technicians.some(
        (tech) => tech.id.toLowerCase() === cleanId.toLowerCase(),
      );
      if (isDuplicate) {
        return `Ya existe un técnico con el ID "${cleanId}".`;
      }

      setTechnicians((prev) => [
        ...prev,
        {
          ...newTechnician,
          id: cleanId,
          name: newTechnician.name.trim(),
          lastName: newTechnician.lastName.trim(),
          specialty: newTechnician.specialty.trim(),
        },
      ]);
      return null;
    },
    [technicians],
  );

  // Alterna entre activo y deshabilitado
  const toggleTechnicianActive = useCallback((id: string) => {
    setTechnicians((prev) =>
      prev.map((tech) =>
        tech.id === id ? { ...tech, active: !tech.active } : tech,
      ),
    );
  }, []);

  // Elimina un técnico de la lista
  const deleteTechnician = useCallback((id: string) => {
    setTechnicians((prev) => prev.filter((tech) => tech.id !== id));
  }, []);

  // Vuelve a los técnicos iniciales
  const resetTechnicians = useCallback(() => {
    setTechnicians(cloneTechnicians(INITIAL_TECHNICIANS));
  }, []);

  return {
    technicians,
    createTechnician,
    toggleTechnicianActive,
    deleteTechnician,
    resetTechnicians,
  };
}
