import type { Equipment } from "@/types/equipment";

// Siguiente ID libre: EQ-001, EQ-002... según el número más alto que exista
export function getNextEquipmentId(equipment: Equipment[]): string {
  const numbers = equipment
    .map((item) => Number(/^EQ-(\d+)$/i.exec(item.id)?.[1]))
    .filter((n) => Number.isFinite(n));
  const next = Math.max(0, ...numbers) + 1;
  return `EQ-${String(next).padStart(3, "0")}`;
}

// Extrae la parte numérica de un ID con formato EQ-<dígitos>.
// Devuelve "" si no coincide con el patrón.
export function extractEquipmentIdSuffix(id: string): string {
  const match = /^EQ-(\d+)$/i.exec(id.trim());
  return match ? match[1] : "";
}

// Fecha de hoy en formato AAAA-MM-DD, con la hora local del usuario
export function getTodayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
