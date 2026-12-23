import axios, { AxiosError } from "axios";
import { getAccessToken } from "@/features/auth/authService";
import {
  DAYS_OF_WEEK,
  type DailyHours,
  type Equipment,
  type EquipmentStatus,
  type MechanicalClassification,
} from "@/types/equipment";

const API_BASE = "/api";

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

// --- Cliente Axios (mismo patrón que authService) ---

const http = axios.create({ baseURL: API_BASE });

http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const ax = err as AxiosError<{ detail?: unknown }>;
    const detail = ax.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (detail) return JSON.stringify(detail);
    return ax.message;
  }
  return err instanceof Error ? err.message : "Error desconocido";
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

// Dominio frontend -> payload del backend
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

// --- Llamadas ---

export async function listDevices(): Promise<Equipment[]> {
  try {
    const { data } = await http.get<DeviceDto[]>("/devices");
    return data.map(fromApi);
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function createDevice(equipment: Equipment): Promise<Equipment> {
  try {
    const { data } = await http.post<DeviceDto>("/devices", toApi(equipment));
    return fromApi(data);
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}

export async function patchDeviceStatus(
  id: string,
  status: EquipmentStatus,
  deliveryDate?: string,
): Promise<Equipment> {
  try {
    const body: { status: EquipmentStatus; delivery_date?: string } = {
      status,
    };
    if (status === "delivered" && deliveryDate) {
      body.delivery_date = deliveryDate;
    }
    const { data } = await http.patch<DeviceDto>(
      `/devices/${encodeURIComponent(id)}/status`,
      body,
    );
    return fromApi(data);
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
}
