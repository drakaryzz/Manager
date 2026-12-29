export const DAYS_OF_WEEK = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export type DailyHours = Record<DayOfWeek, number>;

export type EquipmentStatus =
  | "under_review"
  | "in_repair"
  | "ready_for_pickup"
  | "delivered";

export type MechanicalClassification = "A" | "B" | "C";

interface BaseEquipment {
  id: string;
  intakeDate: string;
  deliveryDate?: string;
  initialCost: number;
  // Precio calculado y guardado por el backend
  finalPrice?: number;
  status: EquipmentStatus;
  technicianId: string;
  dailyHours: DailyHours;
}

export interface MechanicalEquipment extends BaseEquipment {
  type: "mechanical";
  classification: MechanicalClassification;
}

export interface ElectricalEquipment extends BaseEquipment {
  type: "electrical";
  hourlyPowerConsumption: number;
}

export type Equipment = MechanicalEquipment | ElectricalEquipment;
