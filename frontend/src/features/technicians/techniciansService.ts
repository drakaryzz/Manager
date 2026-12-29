import { http, fromAxiosError } from "@/lib/apiClient";
import type { Technician } from "@/types/technician.ts";

// Especialidades soportadas por el backend
export const SPECIALTY_LABELS: Record<string, string> = {
  electrical: "Eléctrica",
  mechanical: "Mecánica",
};

export function getSpecialtyLabel(value: string): string {
  return SPECIALTY_LABELS[value] ?? value;
}

export const SPECIALTY_OPTIONS = [
  { value: "electrical", label: "Eléctrica" },
  { value: "mechanical", label: "Mecánica" },
];

export interface BackendTechnician {
  id: number | string;
  name: string;
  lastName: string;
  specialty: string;
  maxWeeklyHours: number;
  active: boolean;
}

// TODO(ID-BACKEND): Discusión pendiente con backend sobre el ID.
// Por ahora normalizamos cualquier ID entrante al formato TEC00001
// (3 letras TEC + 5 dígitos). Si el backend termina enviando string
// "TEC00001" o un número (1 -> TEC00001), ambos casos funcionan aquí.
export function formatTechnicianId(rawId: number | string): string {
  const raw = String(rawId).trim();
  if (/^TEC\d{5}$/i.test(raw)) return raw.toUpperCase();

  if (/^TEC-?\d+$/i.test(raw)) {
    const digits = raw.replace(/^TEC-?/i, "");
    return `TEC${digits.padStart(5, "0").slice(-5)}`;
  }

  if (/^\d+$/.test(raw)) {
    return `TEC${raw.padStart(5, "0").slice(-5)}`;
  }

  return raw;
}

// PATCH y DELETE usan el ID numérico en la URL
export function toBackendId(displayId: string): number | string {
  const match = /^TEC(\d{5})$/i.exec(displayId.trim());
  return match ? Number(match[1]) : displayId;
}

function normalizeTechnician(raw: BackendTechnician): Technician {
  return {
    id: formatTechnicianId(raw.id),
    name: raw.name,
    lastName: raw.lastName,
    specialty: raw.specialty,
    maxWeeklyHours: raw.maxWeeklyHours,
    active: raw.active,
  };
}

export async function listTechnicians(): Promise<Technician[]> {
  try {
    const { data } = await http.get<BackendTechnician[]>("/technicians");
    return data.map(normalizeTechnician);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export async function createTechnicianRequest(
  technician: Technician,
): Promise<Technician> {
  // TODO(ID-BACKEND): Discusión pendiente con el backend sobre el ID.
  // Según lo acordado, enviamos el ID formateado como "TEC00001".
  // Ojo: el esquema Swagger actual de POST /technicians no declara `id`
  // en el body (allí aparece `id` numérico solo en la respuesta).
  // Si el backend decide generarlo o recibir solo un número, ajustar aquí.
  const payload = {
    id: technician.id, // "TEC00001"
    name: technician.name,
    lastName: technician.lastName,
    specialty: technician.specialty,
    maxWeeklyHours: technician.maxWeeklyHours,
    active: technician.active,
  };

  try {
    const { data } = await http.post<BackendTechnician>(
      "/technicians",
      payload,
    );
    return normalizeTechnician(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

// PATCH /technicians/{technician_id}
export async function updateTechnicianRequest(
  technician: Technician,
): Promise<Technician> {
  const { id, ...payload } = technician;
  try {
    const { data } = await http.patch<BackendTechnician>(
      `/technicians/${toBackendId(id)}`,
      payload,
    );
    return normalizeTechnician(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

// DELETE /technicians/{technician_id} -> 204 sin contenido
export async function deleteTechnicianRequest(id: string): Promise<void> {
  try {
    await http.delete(`/technicians/${toBackendId(id)}`);
  } catch (err) {
    throw fromAxiosError(err);
  }
}
