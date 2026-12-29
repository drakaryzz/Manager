import { http, fromAxiosError } from "@/lib/apiClient";
import {
  DAYS_OF_WEEK,
  type DailyHours,
  type Equipment,
  type EquipmentStatus,
  type MechanicalClassification,
} from "@/types/equipment";

// --- DTOs del backend ---

export interface DeviceDto {
  type: "mechanical" | "electrical";
  id: string;
  hours_per_day: number[];
  initial_cost_price: number;
  details: string;
  final_price: number;
  technician_id: string;
  status: EquipmentStatus;
  intake_date: string;
  delivery_date: string | null;
}

export interface CreateDevicePayload {
  device_type: "mechanical" | "electrical";
  id: string;
  hours_per_day: number[];
  initial_cost_price: number;
  technician_id: string;
  status: EquipmentStatus;
  intake_date: string;
  delivery_date?: string;
  classification?: MechanicalClassification;
  consumption_kw_h?: number;
}

// PATCH /devices/{device_id} -> datos generales (sin id, status ni delivery_date)
export interface UpdateDevicePayload {
  device_type: "mechanical" | "electrical";
  hours_per_day: number[];
  initial_cost_price: number;
  technician_id: string;
  intake_date: string;
  classification?: MechanicalClassification;
  consumption_kw_h?: number;
}

// PATCH /devices/{device_id}/status
export interface PatchDeviceStatusPayload {
  status: EquipmentStatus;
  delivery_date?: string;
}

// --- Mappers ---

function hoursArrayToDailyHours(hours: number[]): DailyHours {
  const dailyHours: DailyHours = {
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    saturday: 0,
    sunday: 0,
  };
  DAYS_OF_WEEK.forEach((day, index) => {
    dailyHours[day] = hours[index] ?? 0;
  });
  return dailyHours;
}

function dailyHoursToArray(dailyHours: DailyHours): number[] {
  return DAYS_OF_WEEK.map((day) => dailyHours[day] ?? 0);
}

function parseClassification(details: string): MechanicalClassification {
  const match = /^Classification\s+([ABC])$/i.exec(details.trim());
  if (match) return match[1].toUpperCase() as MechanicalClassification;
  return "A";
}

function parseConsumption(details: string): number {
  const match = /^Consumption\s+([\d.]+)\s+Kw\/h$/i.exec(details.trim());
  if (match) return Number(match[1]);
  return 1;
}

// Backend DTO -> dominio frontend
export function fromApi(dto: DeviceDto): Equipment {
  const base = {
    id: dto.id,
    intakeDate: dto.intake_date,
    ...(dto.delivery_date ? { deliveryDate: dto.delivery_date } : {}),
    initialCost: dto.initial_cost_price,
    finalPrice: dto.final_price,
    status: dto.status,
    technicianId: dto.technician_id,
    dailyHours: hoursArrayToDailyHours(dto.hours_per_day),
  };

  if (dto.type === "mechanical") {
    return {
      ...base,
      type: "mechanical",
      classification: parseClassification(dto.details),
    };
  }
  return {
    ...base,
    type: "electrical",
    hourlyPowerConsumption: parseConsumption(dto.details),
  };
}

// Dominio frontend -> payload de POST /devices
export function toApi(equipment: Equipment): CreateDevicePayload {
  const base: CreateDevicePayload = {
    device_type: equipment.type,
    id: equipment.id,
    hours_per_day: dailyHoursToArray(equipment.dailyHours),
    initial_cost_price: equipment.initialCost,
    technician_id: equipment.technicianId,
    status: equipment.status,
    intake_date: equipment.intakeDate,
    ...(equipment.status === "delivered" && equipment.deliveryDate
      ? { delivery_date: equipment.deliveryDate }
      : {}),
  };

  if (equipment.type === "mechanical") {
    base.classification = equipment.classification;
  } else {
    base.consumption_kw_h = equipment.hourlyPowerConsumption;
  }
  return base;
}

// Dominio frontend -> payload de PATCH /devices/{device_id}
export function toUpdateApi(equipment: Equipment): UpdateDevicePayload {
  const base: UpdateDevicePayload = {
    device_type: equipment.type,
    hours_per_day: dailyHoursToArray(equipment.dailyHours),
    initial_cost_price: equipment.initialCost,
    technician_id: equipment.technicianId,
    intake_date: equipment.intakeDate,
  };

  if (equipment.type === "mechanical") {
    base.classification = equipment.classification;
  } else {
    base.consumption_kw_h = equipment.hourlyPowerConsumption;
  }
  return base;
}

// --- Llamadas ---

export async function listDevices(): Promise<Equipment[]> {
  try {
    const { data } = await http.get<DeviceDto[]>("/devices");
    return data.map(fromApi);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function getDevice(id: string): Promise<Equipment> {
  try {
    const { data } = await http.get<DeviceDto>(
      `/devices/${encodeURIComponent(id)}`,
    );
    return fromApi(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function createDevice(equipment: Equipment): Promise<Equipment> {
  try {
    const { data } = await http.post<DeviceDto>("/devices", toApi(equipment));
    return fromApi(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

// PATCH /devices/{device_id} -> solo datos generales
export async function updateDevice(
  id: string,
  equipment: Equipment,
): Promise<Equipment> {
  try {
    const { data } = await http.patch<DeviceDto>(
      `/devices/${encodeURIComponent(id)}`,
      toUpdateApi(equipment),
    );
    return fromApi(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

// DELETE /devices/{device_id} -> 204 sin contenido
export async function deleteDevice(id: string): Promise<void> {
  try {
    await http.delete(`/devices/${encodeURIComponent(id)}`);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

// PATCH /devices/{device_id}/status -> estado y fecha de entrega
export async function patchDeviceStatus(
  id: string,
  status: EquipmentStatus,
  deliveryDate?: string,
): Promise<Equipment> {
  try {
    const body: PatchDeviceStatusPayload = { status };
    if (status === "delivered" && deliveryDate) {
      body.delivery_date = deliveryDate;
    }
    const { data } = await http.patch<DeviceDto>(
      `/devices/${encodeURIComponent(id)}/status`,
      body,
    );
    return fromApi(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}
