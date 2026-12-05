export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type DailyHours = Record<DayOfWeek, number>;

export type EquipamntStatus =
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
  status: EquipamntStatus;
  technicianId: string;
  dailyHours: DailyHours;
}

export interface MechanicalEquipament extends BaseEquipment {
  type: "mechanical";
  classification: MechanicalClassification;
}

export interface ElectricalEquipament extends BaseEquipment {
  type: "electrical";
  hourlyPowerConsumption: number;
}

export type Equipment = MechanicalEquipament | ElectricalEquipament;
