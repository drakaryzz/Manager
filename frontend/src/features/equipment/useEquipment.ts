import { useCallback, useEffect, useRef, useState } from "react";
import type { Equipment, EquipmentStatus } from "@/types/equipment";
import {
  createDevice,
  deleteDevice,
  listDevices,
  patchDeviceStatus,
  updateDevice,
} from "./deviceService";

export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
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
    let cancelled = false;
    setLoading(true);
    setError(null);

    listDevices()
      .then((list) => {
        if (cancelled) return;
        setEquipment(list);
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
        // Los datos generales ya quedaron guardados, aunque luego falle el estado
        setEquipment((prev) =>
          prev.map((item) => (item.id === savedBase.id ? savedBase : item)),
        );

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

  const deleteEquipment = useCallback(
    async (id: string): Promise<string | null> => {
      try {
        await deleteDevice(id);
        setEquipment((prev) => prev.filter((item) => item.id !== id));
        return null;
      } catch (err) {
        return err instanceof Error
          ? err.message
          : "No se pudo eliminar el equipo.";
      }
    },
    [],
  );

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
