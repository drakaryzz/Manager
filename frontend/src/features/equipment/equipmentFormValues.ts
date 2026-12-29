import {
  DAYS_OF_WEEK,
  type DailyHours,
  type Equipment,
  type EquipmentStatus,
  type MechanicalClassification,
} from "@/types/equipment";
import { extractEquipmentIdSuffix, getTodayISO } from "./equipmentUtils";

export interface EquipmentFormValues {
  type: "mechanical" | "electrical";
  idSuffix: string;
  intakeDate: string;
  deliveryDate: string;
  initialCost: number;
  classification: MechanicalClassification;
  hourlyPowerConsumption: number;
  technicianId: string;
  status: EquipmentStatus;
  dailyHours: DailyHours;
}

const EMPTY_HOURS: DailyHours = {
  monday: 0,
  tuesday: 0,
  wednesday: 0,
  thursday: 0,
  friday: 0,
  saturday: 0,
  sunday: 0,
};

export function buildCreateValues(
  suggestedId: string,
  technicianId: string,
): EquipmentFormValues {
  return {
    type: "mechanical",
    idSuffix: extractEquipmentIdSuffix(suggestedId),
    intakeDate: getTodayISO(),
    deliveryDate: "",
    initialCost: 0,
    classification: "A",
    hourlyPowerConsumption: 1,
    technicianId,
    status: "under_review",
    dailyHours: { ...EMPTY_HOURS },
  };
}

export function buildEditValues(item: Equipment): EquipmentFormValues {
  const suffix = extractEquipmentIdSuffix(item.id);
  return {
    type: item.type,
    idSuffix: suffix || item.id,
    intakeDate: item.intakeDate,
    deliveryDate: item.deliveryDate ?? "",
    initialCost: item.initialCost,
    classification: item.type === "mechanical" ? item.classification : "A",
    hourlyPowerConsumption:
      item.type === "electrical" ? item.hourlyPowerConsumption : 1,
    technicianId: item.technicianId,
    status: item.status,
    dailyHours: { ...item.dailyHours },
  };
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// Convierte el formulario en un equipo (para la vista previa y para guardar)
export function toEquipment(
  values: EquipmentFormValues,
  id: string,
): Equipment {
  const dailyHours = { ...EMPTY_HOURS };
  for (const day of DAYS_OF_WEEK) {
    dailyHours[day] = toNumber(values.dailyHours?.[day]);
  }

  const base = {
    id,
    intakeDate: values.intakeDate,
    ...(values.status === "delivered"
      ? { deliveryDate: values.deliveryDate }
      : {}),
    initialCost: toNumber(values.initialCost),
    status: values.status,
    technicianId: values.technicianId,
    dailyHours,
  };

  return values.type === "mechanical"
    ? { ...base, type: "mechanical", classification: values.classification }
    : {
        ...base,
        type: "electrical",
        hourlyPowerConsumption: toNumber(values.hourlyPowerConsumption),
      };
}
