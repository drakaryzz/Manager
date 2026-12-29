import type { Equipment } from "@/types/equipment";

// Reconoce MEC00001, ELE00001, MEC-001, ELE-001, EQ-001...
const ID_PATTERN = /^(?:EQ|MEC|ELE)-?(\d+)$/i;

// Siguiente ID libre con formato MEC00001 / ELE00001
export function getNextEquipmentId(
  equipment: Equipment[],
  type: "mechanical" | "electrical" = "mechanical",
): string {
  const numbers = equipment
    .map((item) => Number(ID_PATTERN.exec(item.id.trim())?.[1]))
    .filter((n) => Number.isFinite(n));

  const next = Math.max(0, ...numbers) + 1;
  const prefix = type === "electrical" ? "ELE" : "MEC";
  return `${prefix}${String(next).padStart(5, "0")}`;
}

// Extrae la parte numérica de un ID con formato MEC/ELE/EQ + dígitos.
// Devuelve "" si no coincide con el patrón.
export function extractEquipmentIdSuffix(id: string): string {
  const match = ID_PATTERN.exec(id.trim());
  return match ? match[1] : "";
}

// Fecha de hoy en formato AAAA-MM-DD, con la hora local del usuario
export function getTodayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
