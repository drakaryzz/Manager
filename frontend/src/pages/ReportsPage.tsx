import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Boxes,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Printer,
  Users,
} from "lucide-react";
import { useEquipment } from "@/features/equipment/useEquipment";
import { useTechnicians } from "@/features/technicians/useTechnicians";
import { getSpecialtyLabel } from "@/features/technicians/techniciansService";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/ui/SearchableSelect";
import {
  buildReportData,
  exportReportElementToPDF,
  exportReportToCSV,
  exportReportToExcel,
  exportReportToJSON,
  getEquipmentDisplayName,
  getEquipmentTotalHours,
  getTechnicianFullName,
} from "@/features/reports/reportUtils";

type ExportFormat = "pdf" | "excel" | "csv" | "json";
type ScopeMode = "all" | "single";
type ReportContent = "technicians" | "equipment" | "both";

const FORMAT_HINTS: Record<ExportFormat, string> = {
  pdf: "PDF conserva el diseño de la vista previa.",
  excel: "Excel genera hojas separadas según el contenido activo.",
  csv: "CSV es ideal para abrir los datos en cualquier hoja de cálculo.",
  json: "JSON incluye el reporte completo estructurado.",
};

const FORMAT_ACTIONS: Record<ExportFormat, string> = {
  pdf: "Exportar PDF",
  excel: "Exportar Excel",
  csv: "Exportar CSV",
  json: "Exportar JSON",
};

export function ReportsPage() {
  const {
    equipment,
    loading: loadingEquipment,
    error: errorEquipment,
    refetch: refetchEquipment,
  } = useEquipment();
  const {
    technicians,
    loading: loadingTechs,
    error: errorTechs,
    refetch: refetchTechs,
  } = useTechnicians();

  const [techMode, setTechMode] = useState<ScopeMode>("all");
  const [equipMode, setEquipMode] = useState<ScopeMode>("all");
  const [contentMode, setContentMode] = useState<ReportContent>("both");

  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string>("");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>("");

  const [exportFormat, setExportFormat] = useState<ExportFormat>("pdf");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const reportSheetRef = useRef<HTMLDivElement>(null);

  const includeTechnicians = contentMode !== "equipment";
  const includeEquipment = contentMode !== "technicians";

  const handleContentModeChange = (mode: ReportContent) => {
    setContentMode(mode);
    if (mode === "technicians") {
      setEquipMode("all");
      setSelectedEquipmentId("");
    } else if (mode === "equipment") {
      setTechMode("all");
      setSelectedTechnicianId("");
    }
  };

  const activeTechnicianId =
    includeTechnicians && techMode === "single" && selectedTechnicianId
      ? selectedTechnicianId
      : null;

  const availableEquipmentForSelect = useMemo(() => {
    if (activeTechnicianId) {
      return equipment.filter(
        (item) => item.technicianId === activeTechnicianId,
      );
    }
    return equipment;
  }, [equipment, activeTechnicianId]);

  useEffect(() => {
    if (
      selectedEquipmentId &&
      !availableEquipmentForSelect.some(
        (item) => item.id === selectedEquipmentId,
      )
    ) {
      setSelectedEquipmentId("");
    }
  }, [availableEquipmentForSelect, selectedEquipmentId]);

  const technicianOptions: SearchableOption[] = useMemo(
    () =>
      technicians.map((t) => ({
        value: t.id,
        label: getTechnicianFullName(t),
        sublabel: `${t.id} · ${getSpecialtyLabel(t.specialty)}`,
      })),
    [technicians],
  );

  const equipmentOptions: SearchableOption[] = useMemo(
    () =>
      availableEquipmentForSelect.map((item) => ({
        value: item.id,
        label: getEquipmentDisplayName(item),
        sublabel: `${item.id} · ${getEquipmentTotalHours(item)} h`,
      })),
    [availableEquipmentForSelect],
  );

  const effectiveReport = useMemo(() => {
    const missingTech =
      includeTechnicians && techMode === "single" && !selectedTechnicianId;
    const missingEquip =
      includeEquipment && equipMode === "single" && !selectedEquipmentId;

    if (missingTech || missingEquip) {
      return buildReportData({
        technicians: [],
        equipment: [],
        selectedTechnicianId: null,
        selectedEquipmentId: null,
        includeTechnicians,
        includeEquipment,
      });
    }

    return buildReportData({
      technicians,
      equipment,
      selectedTechnicianId:
        includeTechnicians && techMode === "single"
          ? selectedTechnicianId
          : null,
      selectedEquipmentId:
        includeEquipment && equipMode === "single" ? selectedEquipmentId : null,
      includeTechnicians,
      includeEquipment,
    });
  }, [
    technicians,
    equipment,
    includeTechnicians,
    includeEquipment,
    techMode,
    selectedTechnicianId,
    equipMode,
    selectedEquipmentId,
  ]);

  const scopeLabel = useMemo(() => {
    if (includeTechnicians && techMode === "single" && !selectedTechnicianId) {
      return "Selecciona un técnico para generar la vista previa";
    }
    if (includeEquipment && equipMode === "single" && !selectedEquipmentId) {
      return "Selecciona un equipo para generar la vista previa";
    }
    return effectiveReport.scopeLabel;
  }, [
    includeTechnicians,
    includeEquipment,
    techMode,
    selectedTechnicianId,
    equipMode,
    selectedEquipmentId,
    effectiveReport.scopeLabel,
  ]);

  const loading = loadingEquipment || loadingTechs;
  const error = errorEquipment || errorTechs;

  const retry = () => {
    refetchEquipment();
    refetchTechs();
  };

  const handleExport = async () => {
    setExportError(null);
    setExporting(true);
    try {
      if (exportFormat === "pdf") {
        if (!reportSheetRef.current) return;
        await exportReportElementToPDF(reportSheetRef.current);
      } else if (exportFormat === "excel") {
        await exportReportToExcel(effectiveReport);
      } else if (exportFormat === "csv") {
        exportReportToCSV(effectiveReport);
      } else {
        exportReportToJSON(effectiveReport);
      }
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "No se pudo generar la exportación.",
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const kpiCards = [
    ...(includeTechnicians
      ? [
          {
            key: "techs",
            value: effectiveReport.technicianCount,
            label: "Técnicos",
          },
        ]
      : []),
    ...(includeEquipment
      ? [
          {
            key: "equip",
            value: effectiveReport.equipmentCount,
            label: "Equipos",
          },
        ]
      : []),
    {
      key: "hours",
      value: `${effectiveReport.totalHours} h`,
      label: "Horas trabajadas",
    },
  ];

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #report-print-sheet,
          #report-print-sheet * {
            visibility: visible;
          }
          #report-print-sheet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            padding: 24px !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="Reportes del taller"
          description="Elige qué datos incluir, revisa el resultado y luego expórtalo o imprímelo."
        />

        {error && (
          <Alert
            action={
              <Button variant="danger" size="sm" onClick={retry}>
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside>
            <Card className="p-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Configurar reporte
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selecciona los datos que quieres incluir.
              </p>

              <div className="mt-5 space-y-5">
                {/* Contenido del reporte */}
                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Contenido del reporte
                  </p>

                  <SegmentedControl
                    label="Contenido del reporte"
                    value={contentMode}
                    onChange={handleContentModeChange}
                    options={[
                      { value: "technicians", label: "Técnicos" },
                      { value: "equipment", label: "Equipos" },
                      { value: "both", label: "Ambos" },
                    ]}
                  />
                </div>

                {/* Técnicos: solo visible si includeTechnicians */}
                {includeTechnicians && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <Users className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                      <span>Técnicos</span>
                    </div>

                    <SegmentedControl
                      label="Técnicos"
                      value={techMode}
                      onChange={(mode) => {
                        setTechMode(mode);
                        if (mode === "all") setSelectedTechnicianId("");
                      }}
                      options={[
                        { value: "all", label: "Todos los técnicos" },
                        { value: "single", label: "Un técnico" },
                      ]}
                    />

                    {techMode === "single" && (
                      <SearchableSelect
                        id="report-technician"
                        label="Buscar técnico"
                        value={selectedTechnicianId}
                        options={technicianOptions}
                        placeholder="Nombre, apellido o ID…"
                        emptyMessage="No hay técnicos que coincidan."
                        onChange={setSelectedTechnicianId}
                      />
                    )}
                  </div>
                )}

                {/* Equipos: solo visible si includeEquipment */}
                {includeEquipment && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <Boxes className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                      <span>Equipos</span>
                    </div>

                    <SegmentedControl
                      label="Equipos"
                      value={equipMode}
                      onChange={(mode) => {
                        setEquipMode(mode);
                        if (mode === "all") setSelectedEquipmentId("");
                      }}
                      options={[
                        { value: "all", label: "Todos los equipos" },
                        { value: "single", label: "Un equipo" },
                      ]}
                    />

                    {equipMode === "single" && (
                      <SearchableSelect
                        id="report-equipment"
                        label="Buscar equipo"
                        value={selectedEquipmentId}
                        options={equipmentOptions}
                        placeholder="ID o tipo de equipo…"
                        emptyMessage={
                          activeTechnicianId
                            ? "Este técnico no tiene equipos asignados."
                            : "No hay equipos que coincidan."
                        }
                        onChange={setSelectedEquipmentId}
                      />
                    )}
                  </div>
                )}

                {/* Formato de exportación */}
                <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-teal-900/60">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Formato de exportación
                  </p>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { value: "pdf", label: "PDF", icon: FileText },
                        {
                          value: "excel",
                          label: "Excel",
                          icon: FileSpreadsheet,
                        },
                        { value: "csv", label: "CSV", icon: FileSpreadsheet },
                        { value: "json", label: "JSON", icon: FileJson },
                      ] as const
                    ).map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setExportFormat(value)}
                        className={[
                          "inline-flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer",
                          exportFormat === value
                            ? "border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-900/60 dark:text-teal-100"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-teal-800 dark:bg-teal-900/40 dark:text-slate-300 dark:hover:bg-teal-900/70",
                        ].join(" ")}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {FORMAT_HINTS[exportFormat]}
                  </p>

                  {exportError && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                      {exportError}
                    </p>
                  )}

                  <Button
                    variant="teal"
                    onClick={handleExport}
                    disabled={loading || Boolean(error)}
                    isLoading={exporting}
                    loadingText="Generando…"
                    className="w-full"
                  >
                    <Download className="h-4 w-4" />
                    <span>{FORMAT_ACTIONS[exportFormat]}</span>
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={handlePrint}
                    disabled={loading || Boolean(error)}
                    className="w-full"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Imprimir reporte</span>
                  </Button>
                </div>
              </div>
            </Card>
          </aside>

          <div className="rounded-2xl border border-slate-200 bg-slate-100/70 p-5 dark:border-teal-900 dark:bg-teal-950/60">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Vista previa
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Revisa el contenido antes de exportar o imprimir.
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-900/60 dark:text-teal-200">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                Se actualiza con los filtros
              </span>
            </div>

            {loading || error ? (
              <Card className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                {loading
                  ? "Cargando datos del taller…"
                  : "No hay vista previa sin datos del backend."}
              </Card>
            ) : (
              <div
                id="report-print-sheet"
                ref={reportSheetRef}
                className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
                      Taller Central
                    </p>
                    <h3 className="mt-1 text-2xl font-bold text-slate-900">
                      Reporte de operaciones
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{scopeLabel}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                      Fecha de generación
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {effectiveReport.generatedAtLabel}
                    </p>
                  </div>
                </div>

                <div
                  className={`mt-5 grid gap-3 ${
                    kpiCards.length === 3 ? "grid-cols-3" : "grid-cols-2"
                  }`}
                >
                  {kpiCards.map((card) => (
                    <div
                      key={card.key}
                      className="rounded-xl bg-slate-100 px-4 py-3"
                    >
                      <p className="text-2xl font-bold text-slate-900">
                        {card.value}
                      </p>
                      <p className="text-xs text-slate-500">{card.label}</p>
                    </div>
                  ))}
                </div>

                {includeTechnicians && (
                  <div className="mt-6">
                    <h4 className="mb-2 text-sm font-bold text-slate-900">
                      Horas por técnico
                    </h4>
                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                            <th className="px-3 py-2 font-semibold">Técnico</th>
                            <th className="px-3 py-2 font-semibold">
                              Especialidad
                            </th>
                            <th className="px-3 py-2 text-right font-semibold">
                              Horas
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {effectiveReport.hoursByTechnician.length === 0 ? (
                            <tr>
                              <td
                                colSpan={3}
                                className="px-3 py-4 text-center text-slate-400"
                              >
                                Sin técnicos para mostrar.
                              </td>
                            </tr>
                          ) : (
                            effectiveReport.hoursByTechnician.map((row) => (
                              <tr key={row.technicianId}>
                                <td className="px-3 py-2 font-medium text-slate-800">
                                  {row.name}
                                </td>
                                <td className="px-3 py-2 text-slate-600">
                                  {row.specialty}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-800">
                                  {row.hours} h
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {includeEquipment && (
                  <div className="mt-5">
                    <h4 className="mb-2 text-sm font-bold text-slate-900">
                      Detalle de equipos
                    </h4>
                    <div className="overflow-hidden rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                            <th className="px-3 py-2 font-semibold">Equipo</th>
                            <th className="px-3 py-2 font-semibold">ID</th>
                            <th className="px-3 py-2 font-semibold">Técnico</th>
                            <th className="px-3 py-2 font-semibold">Estado</th>
                            <th className="px-3 py-2 text-right font-semibold">
                              Horas
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {effectiveReport.equipmentDetail.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-3 py-4 text-center text-slate-400"
                              >
                                Sin equipos para mostrar.
                              </td>
                            </tr>
                          ) : (
                            effectiveReport.equipmentDetail.map((row) => (
                              <tr key={row.id}>
                                <td className="px-3 py-2 font-medium text-slate-800">
                                  {row.equipmentName}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                                  {row.id}
                                </td>
                                <td className="px-3 py-2 text-slate-600">
                                  {row.technicianName}
                                </td>
                                <td className="px-3 py-2 text-slate-600">
                                  {row.statusLabel}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-800">
                                  {row.hours} h
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
                  <span>Gestión de Taller / Reporte generado</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
