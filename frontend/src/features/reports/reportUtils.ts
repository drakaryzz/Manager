import {
  DAYS_OF_WEEK,
  type Equipment,
  type EquipmentStatus,
} from "@/types/equipment";
import type { Technician } from "@/types/technician.ts";
import { STATUS_CONFIG } from "@/features/equipment/equipmentStatus";
import { getSpecialtyLabel } from "@/features/technicians/techniciansService";

export interface TechnicianHoursRow {
  technicianId: string;
  name: string;
  specialty: string;
  hours: number;
}

export interface EquipmentDetailRow {
  id: string;
  equipmentName: string;
  technicianId: string;
  technicianName: string;
  statusLabel: string;
  status: EquipmentStatus;
  hours: number;
}

export interface ReportData {
  generatedAt: string;
  generatedAtLabel: string;
  scopeLabel: string;
  includeTechnicians: boolean;
  includeEquipment: boolean;
  technicianCount: number;
  equipmentCount: number;
  totalHours: number;
  hoursByTechnician: TechnicianHoursRow[];
  equipmentDetail: EquipmentDetailRow[];
}

// TODO(backend): cuando Equipment tenga campo `name`, devolverlo aquí.
export function getEquipmentDisplayName(item: Equipment): string {
  const maybeNamed = item as Equipment & { name?: string };
  if (maybeNamed.name && maybeNamed.name.trim()) {
    return maybeNamed.name.trim();
  }

  if (item.type === "mechanical") {
    return `Mecánico · Clase ${item.classification}`;
  }
  const consumption = String(item.hourlyPowerConsumption).replace(".", ",");
  return `Eléctrico · ${consumption} kW`;
}

export function getEquipmentTotalHours(item: Equipment): number {
  return DAYS_OF_WEEK.reduce(
    (sum, day) => sum + (item.dailyHours[day] ?? 0),
    0,
  );
}

export function getTechnicianFullName(t?: Technician): string {
  if (!t) return "Técnico no encontrado";
  return `${t.name} ${t.lastName}`.trim();
}

export function formatSpanishShortDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return formatted.replace(".", "");
}

export function buildReportData(params: {
  technicians: Technician[];
  equipment: Equipment[];
  selectedTechnicianId: string | null;
  selectedEquipmentId: string | null;
  includeTechnicians?: boolean;
  includeEquipment?: boolean;
}): ReportData {
  const {
    technicians,
    equipment,
    selectedTechnicianId,
    selectedEquipmentId,
    includeTechnicians = true,
    includeEquipment = true,
  } = params;

  const technicianById = new Map(technicians.map((t) => [t.id, t]));

  const filteredTechnicians = selectedTechnicianId
    ? technicians.filter((t) => t.id === selectedTechnicianId)
    : technicians;

  let filteredEquipment = equipment;
  if (selectedTechnicianId) {
    filteredEquipment = filteredEquipment.filter(
      (item) => item.technicianId === selectedTechnicianId,
    );
  }
  if (selectedEquipmentId) {
    filteredEquipment = filteredEquipment.filter(
      (item) => item.id === selectedEquipmentId,
    );
  }

  const equipmentDetail: EquipmentDetailRow[] = includeEquipment
    ? filteredEquipment.map((item) => {
        const tech = technicianById.get(item.technicianId);
        return {
          id: item.id,
          equipmentName: getEquipmentDisplayName(item),
          technicianId: item.technicianId,
          technicianName: getTechnicianFullName(tech),
          status: item.status,
          statusLabel: STATUS_CONFIG[item.status].label,
          hours: Number(getEquipmentTotalHours(item).toFixed(2)),
        };
      })
    : [];

  const hoursByTechMap = new Map<string, number>();
  for (const item of filteredEquipment) {
    const current = hoursByTechMap.get(item.technicianId) ?? 0;
    hoursByTechMap.set(
      item.technicianId,
      current + getEquipmentTotalHours(item),
    );
  }

  const hoursByTechnician: TechnicianHoursRow[] = includeTechnicians
    ? filteredTechnicians.map((t) => ({
        technicianId: t.id,
        name: getTechnicianFullName(t),
        specialty: getSpecialtyLabel(t.specialty),
        hours: Number((hoursByTechMap.get(t.id) ?? 0).toFixed(2)),
      }))
    : [];

  const totalHours = Number(
    filteredEquipment
      .reduce((sum, item) => sum + getEquipmentTotalHours(item), 0)
      .toFixed(2),
  );

  const techLabel = selectedTechnicianId
    ? (() => {
        const tech = technicianById.get(selectedTechnicianId);
        return tech ? getTechnicianFullName(tech) : "Técnico seleccionado";
      })()
    : "Todos los técnicos";

  const equipLabel = selectedEquipmentId
    ? (() => {
        const eq = equipment.find((e) => e.id === selectedEquipmentId);
        return eq
          ? `${getEquipmentDisplayName(eq)} (${eq.id})`
          : selectedEquipmentId;
      })()
    : "Todos los equipos";

  const scopeParts: string[] = [];
  if (includeTechnicians) scopeParts.push(techLabel);
  if (includeEquipment) scopeParts.push(equipLabel);

  const now = new Date();

  return {
    generatedAt: now.toISOString(),
    generatedAtLabel: formatSpanishShortDate(now),
    scopeLabel: scopeParts.join(" · "),
    includeTechnicians,
    includeEquipment,
    technicianCount: includeTechnicians ? filteredTechnicians.length : 0,
    equipmentCount: includeEquipment ? equipmentDetail.length : 0,
    totalHours,
    hoursByTechnician,
    equipmentDetail,
  };
}

// --- Exportadores ---

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToJSON(report: ReportData) {
  const json = JSON.stringify(report, null, 2);
  triggerDownload(
    new Blob([json], { type: "application/json;charset=utf-8" }),
    "reporte-taller.json",
  );
}

function csvEscape(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportToCSV(report: ReportData) {
  const lines: string[] = [];

  lines.push("RESUMEN");
  lines.push(
    ["Generado", "Técnicos", "Equipos", "Horas trabajadas", "Filtros"]
      .map(csvEscape)
      .join(","),
  );
  lines.push(
    [
      report.generatedAtLabel,
      report.technicianCount,
      report.equipmentCount,
      report.totalHours,
      report.scopeLabel,
    ]
      .map(csvEscape)
      .join(","),
  );

  if (report.includeTechnicians) {
    lines.push("");
    lines.push("HORAS POR TÉCNICO");
    lines.push(["ID", "Técnico", "Especialidad", "Horas"].join(","));
    for (const row of report.hoursByTechnician) {
      lines.push(
        [row.technicianId, row.name, row.specialty, row.hours]
          .map(csvEscape)
          .join(","),
      );
    }
  }

  if (report.includeEquipment) {
    lines.push("");
    lines.push("DETALLE DE EQUIPOS");
    lines.push(["ID", "Equipo", "Técnico", "Estado", "Horas"].join(","));
    for (const row of report.equipmentDetail) {
      lines.push(
        [
          row.id,
          row.equipmentName,
          row.technicianName,
          row.statusLabel,
          row.hours,
        ]
          .map(csvEscape)
          .join(","),
      );
    }
  }

  const csv = `\uFEFF${lines.join("\r\n")}`;
  triggerDownload(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    "reporte-taller.csv",
  );
}

export async function exportReportToExcel(report: ReportData) {
  // Las librerías pesadas se descargan solo al exportar
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.aoa_to_sheet([
    ["Reporte del taller"],
    ["Fecha de generación", report.generatedAtLabel],
    ["Filtros", report.scopeLabel],
    ["Técnicos", report.technicianCount],
    ["Equipos", report.equipmentCount],
    ["Horas trabajadas", report.totalHours],
  ]);
  XLSX.utils.book_append_sheet(wb, summarySheet, "Resumen");

  if (report.includeTechnicians) {
    const techSheet = XLSX.utils.json_to_sheet(
      report.hoursByTechnician.map((r) => ({
        ID: r.technicianId,
        Técnico: r.name,
        Especialidad: r.specialty,
        Horas: r.hours,
      })),
    );
    XLSX.utils.book_append_sheet(wb, techSheet, "Horas por técnico");
  }

  if (report.includeEquipment) {
    const equipSheet = XLSX.utils.json_to_sheet(
      report.equipmentDetail.map((r) => ({
        ID: r.id,
        Equipo: r.equipmentName,
        Técnico: r.technicianName,
        Estado: r.statusLabel,
        Horas: r.hours,
      })),
    );
    XLSX.utils.book_append_sheet(wb, equipSheet, "Detalle de equipos");
  }

  XLSX.writeFile(wb, "reporte-taller.xlsx");
}

export async function exportReportElementToPDF(element: HTMLElement) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import("jspdf"),
    import("html2canvas-pro"),
  ]);
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * usableWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, "PNG", margin, position, usableWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    pdf.addPage();
    position = margin - (imgHeight - heightLeft);
    pdf.addImage(imgData, "PNG", margin, position, usableWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save("reporte-taller.pdf");
}
