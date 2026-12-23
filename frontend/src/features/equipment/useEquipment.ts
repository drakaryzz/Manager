import { useCallback, useEffect, useRef, useState } from "react";
import type { Equipment, EquipmentStatus } from "@/types/equipment";
import {
  createDevice,
  listDevices,
  patchDeviceStatus,
  updateDevice,
} from "./deviceService";

// TODO(backend): capa temporal de overrides locales para que eliminar
// funcione y sobreviva recargas mientras no exista DELETE /devices/{id}.
const EQUIPMENT_OVERRIDES_STORAGE_KEY =
  "workshop_manager_equipment_overrides_v1";

interface EquipmentOverrides {
  deleted: string[];
}

function loadOverrides(): EquipmentOverrides {
  try {
    const raw = window.localStorage.getItem(EQUIPMENT_OVERRIDES_STORAGE_KEY);
    if (!raw) return { deleted: [] };
    const parsed = JSON.parse(raw) as Partial<EquipmentOverrides>;
    return {
      deleted: Array.isArray(parsed.deleted)
        ? parsed.deleted.filter((v): v is string => typeof v === "string")
        : [],
    };
  } catch {
    return { deleted: [] };
  }
}

function saveOverrides(overrides: EquipmentOverrides) {
  try {
    window.localStorage.setItem(
      EQUIPMENT_OVERRIDES_STORAGE_KEY,
      JSON.stringify(overrides),
    );
  } catch {
    // Si localStorage falla, el estado en memoria sigue funcionando
  }
}

function applyOverrides(
  list: Equipment[],
  overrides: EquipmentOverrides,
): Equipment[] {
  const deleted = new Set(overrides.deleted);
  return list.filter((item) => !deleted.has(item.id));
}

export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [overrides, setOverrides] = useState<EquipmentOverrides>(() =>
    loadOverrides(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Ref para consultar el equipo actual sin recrear callbacks
  const equipmentRef = useRef(equipment);
  useEffect(() => {
    equipmentRef.current = equipment;
  }, [equipment]);

  const refetch = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    saveOverrides(overrides);
  }, [overrides]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listDevices()
      .then((list) => {
        if (cancelled) return;
        setEquipment(applyOverrides(list, loadOverrides()));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar los equipos.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const createEquipment = useCallback(
    async (newEquipment: Equipment): Promise<string | null> => {
      try {
        const created = await createDevice(newEquipment);
        setEquipment((prev) => [...prev, created]);

        setOverrides((prev) => ({
          deleted: prev.deleted.filter((id) => id !== created.id),
        }));

        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo crear el equipo.";
      }
    },
    [],
  );

  // Editar: primero PATCH /devices/{id} con datos generales y,
  // si cambió el estado o la fecha de entrega, PATCH /devices/{id}/status.
  const updateEquipment = useCallback(
    async (updated: Equipment): Promise<string | null> => {
      try {
        const current = equipmentRef.current.find(
          (item) => item.id === updated.id,
        );

        const savedBase = await updateDevice(updated.id, updated);

        const statusOrDateChanged =
          !current ||
          current.status !== updated.status ||
          (updated.status === "delivered" &&
            current.deliveryDate !== updated.deliveryDate);

        const saved = statusOrDateChanged
          ? await patchDeviceStatus(
              updated.id,
              updated.status,
              updated.deliveryDate,
            )
          : savedBase;

        setEquipment((prev) =>
          prev.map((item) => (item.id === saved.id ? saved : item)),
        );
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo actualizar el equipo.";
      }
    },
    [],
  );

  const changeEquipmentStatus = useCallback(
    async (
      id: string,
      status: EquipmentStatus,
      deliveryDate?: string,
    ): Promise<string | null> => {
      try {
        const saved = await patchDeviceStatus(id, status, deliveryDate);
        setEquipment((prev) =>
          prev.map((item) => (item.id === saved.id ? saved : item)),
        );
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del equipo.";
      }
    },
    [],
  );

  // TODO(backend): reemplazar por DELETE /devices/{id} cuando exista.
  const deleteEquipment = useCallback((id: string) => {
    setEquipment((prev) => prev.filter((item) => item.id !== id));
    setOverrides((prev) => ({
      deleted: Array.from(new Set([...prev.deleted, id])),
    }));
  }, []);

  return {
    equipment,
    loading,
    error,
    refetch,
    createEquipment,
    updateEquipment,
    changeEquipmentStatus,
    deleteEquipment,
  };
}
