import { useCallback, useEffect, useState } from "react";
import {
  DAYS_OF_WEEK,
  type DailyHours,
  type Equipment,
  type EquipmentStatus,
} from "@/types/equipment";

const EQUIPMENT_STORAGE_KEY = "workshop_manager_equipment_v1";

const VALID_STATUSES: readonly EquipmentStatus[] = [
  "under_review",
  "in_repair",
  "ready_for_pickup",
  "delivered",
];

// Equipos iniciales (los del boceto) para probar sin backend
const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: "EQ-001",
    type: "mechanical",
    classification: "A",
    intakeDate: "2026-12-07",
    initialCost: 120,
    status: "in_repair",
    technicianId: "TEC-001",
    dailyHours: {
      monday: 4,
      tuesday: 4,
      wednesday: 4,
      thursday: 3,
      friday: 3,
      saturday: 0,
      sunday: 0,
    },
  },
  {
    id: "EQ-002",
    type: "electrical",
    hourlyPowerConsumption: 2.5,
    intakeDate: "2026-12-07",
    initialCost: 90,
    status: "under_review",
    technicianId: "TEC-002",
    dailyHours: {
      monday: 3,
      tuesday: 3,
      wednesday: 2,
      thursday: 2,
      friday: 2,
      saturday: 0,
      sunday: 0,
    },
  },
  {
    id: "EQ-003",
    type: "mechanical",
    classification: "C",
    intakeDate: "2026-12-07",
    initialCost: 200,
    status: "ready_for_pickup",
    technicianId: "TEC-001",
    dailyHours: {
      monday: 6,
      tuesday: 6,
      wednesday: 5,
      thursday: 5,
      friday: 4,
      saturday: 0,
      sunday: 0,
    },
  },
  {
    id: "EQ-004",
    type: "electrical",
    hourlyPowerConsumption: 4,
    intakeDate: "2026-12-07",
    deliveryDate: "2026-12-11",
    initialCost: 60,
    status: "delivered",
    technicianId: "TEC-002",
    dailyHours: {
      monday: 2,
      tuesday: 2,
      wednesday: 2,
      thursday: 2,
      friday: 0,
      saturday: 0,
      sunday: 0,
    },
  },
];

// Copia profunda para que los datos iniciales nunca se modifiquen por referencia
function cloneEquipment(list: Equipment[]): Equipment[] {
  return list.map((item) => ({ ...item, dailyHours: { ...item.dailyHours } }));
}

// Comprueba que las horas de cada día sean números entre 0 y 24
function isValidDailyHours(value: unknown): value is DailyHours {
  if (typeof value !== "object" || value === null) return false;
  const hours = value as Record<string, unknown>;
  return DAYS_OF_WEEK.every((day) => {
    const dayHours = hours[day];
    return (
      typeof dayHours === "number" &&
      Number.isFinite(dayHours) &&
      dayHours >= 0 &&
      dayHours <= 24
    );
  });
}

// Comprueba que un dato guardado tenga la estructura de un equipo válido
function isValidEquipment(value: unknown): value is Equipment {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;

  const hasValidBase =
    typeof e.id === "string" &&
    e.id.trim().length > 0 &&
    typeof e.intakeDate === "string" &&
    (e.deliveryDate === undefined || typeof e.deliveryDate === "string") &&
    typeof e.initialCost === "number" &&
    Number.isFinite(e.initialCost) &&
    e.initialCost >= 0 &&
    typeof e.status === "string" &&
    VALID_STATUSES.includes(e.status as EquipmentStatus) &&
    typeof e.technicianId === "string" &&
    isValidDailyHours(e.dailyHours);

  if (!hasValidBase) return false;

  if (e.type === "mechanical") {
    return (
      e.classification === "A" ||
      e.classification === "B" ||
      e.classification === "C"
    );
  }
  if (e.type === "electrical") {
    return (
      typeof e.hourlyPowerConsumption === "number" &&
      Number.isFinite(e.hourlyPowerConsumption) &&
      e.hourlyPowerConsumption > 0
    );
  }
  return false;
}

// Lee los equipos guardados; si no hay o están dañados, usa los iniciales
function loadEquipmentFromStorage(): Equipment[] {
  try {
    const raw = window.localStorage.getItem(EQUIPMENT_STORAGE_KEY);
    if (!raw) return cloneEquipment(INITIAL_EQUIPMENT);

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidEquipment)) {
      return cloneEquipment(INITIAL_EQUIPMENT);
    }
    return parsed;
  } catch {
    return cloneEquipment(INITIAL_EQUIPMENT);
  }
}

// Hook que gestiona los equipos y su persistencia en localStorage
export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>(() =>
    loadEquipmentFromStorage(),
  );

  // Guarda la lista cada vez que cambia
  useEffect(() => {
    try {
      window.localStorage.setItem(
        EQUIPMENT_STORAGE_KEY,
        JSON.stringify(equipment),
      );
    } catch {
      // Si localStorage falla, el estado en memoria sigue funcionando
    }
  }, [equipment]);

  // Crea un equipo. Devuelve un mensaje de error, o null si todo salió bien
  const createEquipment = useCallback(
    (newEquipment: Equipment): string | null => {
      const cleanId = newEquipment.id.trim();
      if (!cleanId) return "El ID no puede estar vacío.";

      const isDuplicate = equipment.some(
        (item) => item.id.toLowerCase() === cleanId.toLowerCase(),
      );
      if (isDuplicate) {
        return `Ya existe un equipo con el ID "${cleanId}".`;
      }

      setEquipment((prev) => [...prev, { ...newEquipment, id: cleanId }]);
      return null;
    },
    [equipment],
  );

  // Reemplaza los datos de un equipo existente (el ID no cambia)
  const updateEquipment = useCallback((updated: Equipment) => {
    setEquipment((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  }, []);

  // Cambia solo el estado de un equipo
  const changeEquipmentStatus = useCallback(
    (id: string, status: EquipmentStatus) => {
      setEquipment((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
    },
    [],
  );

  // Elimina un equipo de la lista
  const deleteEquipment = useCallback((id: string) => {
    setEquipment((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Vuelve a los equipos iniciales
  const resetEquipment = useCallback(() => {
    setEquipment(cloneEquipment(INITIAL_EQUIPMENT));
  }, []);

  return {
    equipment,
    createEquipment,
    updateEquipment,
    changeEquipmentStatus,
    deleteEquipment,
    resetEquipment,
  };
}
