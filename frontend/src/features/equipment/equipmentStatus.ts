import type { EquipmentStatus } from "@/types/equipment";

// Orden en el que se muestran los estados en el resumen
export const STATUS_ORDER: EquipmentStatus[] = [
  "in_repair",
  "under_review",
  "ready_for_pickup",
  "delivered",
];

export const STATUS_CONFIG: Record<
  EquipmentStatus,
  { label: string; shortLabel: string; className: string; barClassName: string }
> = {
  under_review: {
    label: "En revisión",
    shortLabel: "Revisión",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
    barClassName: "bg-sky-400",
  },
  in_repair: {
    label: "En reparación",
    shortLabel: "Reparación",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    barClassName: "bg-amber-400",
  },
  ready_for_pickup: {
    label: "Listo para entrega",
    shortLabel: "Para entrega",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
    barClassName: "bg-emerald-400",
  },
  delivered: {
    label: "Entregado",
    shortLabel: "Entregado",
    className:
      "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    barClassName: "bg-slate-400 dark:bg-slate-300",
  },
};
