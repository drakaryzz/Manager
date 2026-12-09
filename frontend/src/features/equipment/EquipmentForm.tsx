import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import {
  DAYS_OF_WEEK,
  type DailyHours,
  type DayOfWeek,
  type Equipment,
  type EquipmentStatus,
  type MechanicalClassification,
} from "@/types/equipment";
import type { Technician } from "@/types/technician.ts";
import { calculateEquipmentPrice } from "@/lib/pricing";
import { Select, type SelectOption } from "@/components/ui/Select";
import { STATUS_CONFIG } from "./equipmentStatus";
import { extractEquipmentIdSuffix, getTodayISO } from "./equipmentUtils";
import { createPortal } from "react-dom";

interface EquipmentFormProps {
  isOpen: boolean;
  equipmentToEdit: Equipment | null;
  suggestedId: string;
  technicians: Technician[];
  hourlyRate: number;
  onClose: () => void;
  onSubmitEquipment: (equipment: Equipment) => string | null;
}

interface EquipmentFormValues {
  type: "mechanical" | "electrical";
  idSuffix: string;
  intakeDate: string;
  deliveryDate: string;
  initialCost: number;
  classification: MechanicalClassification;
  hourlyPowerConsumption: number;
  technicianId: string;
  status: EquipmentStatus;
  dailyHours: DailyHours;
}

const MAX_DAILY_HOURS = 24;
const MAX_ID_DIGITS = 10;

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: "Lun",
  tuesday: "Mar",
  wednesday: "Mié",
  thursday: "Jue",
  friday: "Vie",
  saturday: "Sáb",
  sunday: "Dom",
};

const TYPE_OPTIONS = [
  { value: "mechanical", label: "Mecánico" },
  { value: "electrical", label: "Eléctrico" },
] as const;

const CLASSIFICATION_OPTIONS: SelectOption[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "C", label: "C" },
];

// Orden lógico del flujo de una reparación
const STATUS_OPTIONS: EquipmentStatus[] = [
  "under_review",
  "in_repair",
  "ready_for_pickup",
  "delivered",
];

const STATUS_SELECT_OPTIONS: SelectOption[] = STATUS_OPTIONS.map((status) => ({
  value: status,
  label: STATUS_CONFIG[status].label,
}));

const EMPTY_HOURS: DailyHours = {
  monday: 0,
  tuesday: 0,
  wednesday: 0,
  thursday: 0,
  friday: 0,
  saturday: 0,
  sunday: 0,
};

const ENTER_ANIMATION = "animate-field-in motion-reduce:animate-none";

const LABEL_CLASS =
  "block text-xs font-semibold text-slate-700 dark:text-slate-300";

function inputClass(hasError: boolean): string {
  return [
    "w-full rounded-xl border px-3 py-2 text-sm",
    "transition-colors duration-200",
    "text-slate-900 dark:text-white",
    "placeholder:text-slate-400 dark:placeholder:text-slate-500",
    "focus:outline-none focus:ring-2",
    hasError
      ? "border-red-400 bg-white focus:border-red-500 focus:ring-red-500/30 dark:border-red-600 dark:bg-red-950/20 dark:focus:border-red-500 dark:focus:ring-red-500/40"
      : "border-slate-300 bg-white focus:border-amber-500 focus:ring-amber-500/30 dark:border-teal-800 dark:bg-teal-900/40 dark:focus:border-amber-400 dark:focus:ring-amber-400/40",
  ].join(" ");
}

// Estilo del contenedor del input con prefijo fijo (EQ-)
function prefixedInputWrapperClass(
  hasError: boolean,
  readOnly: boolean,
): string {
  return [
    "flex w-full overflow-hidden rounded-xl border text-sm transition-colors duration-200",
    "text-slate-900 dark:text-white",
    "focus-within:ring-2",
    readOnly ? "cursor-not-allowed opacity-60" : "",
    hasError
      ? "border-red-400 bg-white focus-within:border-red-500 focus-within:ring-red-500/30 dark:border-red-600 dark:bg-red-950/20 dark:focus-within:border-red-500 dark:focus-within:ring-red-500/40"
      : "border-slate-300 bg-white focus-within:border-amber-500 focus-within:ring-amber-500/30 dark:border-teal-800 dark:bg-teal-900/40 dark:focus-within:border-amber-400 dark:focus-within:ring-amber-400/40",
  ].join(" ");
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-600 dark:text-red-400">{message}</p>;
}

// Valores iniciales para crear un equipo nuevo
function buildCreateValues(
  suggestedId: string,
  technicianId: string,
): EquipmentFormValues {
  return {
    type: "mechanical",
    idSuffix: extractEquipmentIdSuffix(suggestedId),
    intakeDate: getTodayISO(),
    deliveryDate: "",
    initialCost: 0,
    classification: "A",
    hourlyPowerConsumption: 1,
    technicianId,
    status: "under_review",
    dailyHours: { ...EMPTY_HOURS },
  };
}

// Valores del formulario a partir de un equipo existente
function buildEditValues(item: Equipment): EquipmentFormValues {
  return {
    type: item.type,
    idSuffix: extractEquipmentIdSuffix(item.id),
    intakeDate: item.intakeDate,
    deliveryDate: item.deliveryDate ?? "",
    initialCost: item.initialCost,
    classification: item.type === "mechanical" ? item.classification : "A",
    hourlyPowerConsumption:
      item.type === "electrical" ? item.hourlyPowerConsumption : 1,
    technicianId: item.technicianId,
    status: item.status,
    dailyHours: { ...item.dailyHours },
  };
}

// Convierte a número; si no es válido devuelve 0 (solo para la vista previa)
function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// Componente externo: solo decide si el formulario se muestra
export function EquipmentForm(props: EquipmentFormProps) {
  if (!props.isOpen) return null;
  return <EquipmentFormDialog {...props} />;
}

// Componente interno: nace ya con los valores correctos (crear o editar)
function EquipmentFormDialog({
  equipmentToEdit,
  suggestedId,
  technicians,
  hourlyRate,
  onClose,
  onSubmitEquipment,
}: EquipmentFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isEditing = equipmentToEdit !== null;

  // Solo técnicos activos; al editar se mantiene el técnico ya asignado
  const availableTechnicians = technicians.filter(
    (t) => t.active || t.id === equipmentToEdit?.technicianId,
  );
  const defaultTechnicianId = technicians.find((t) => t.active)?.id ?? "";

  const technicianOptions: SelectOption[] = availableTechnicians.map((t) => ({
    value: t.id,
    label: `${t.name} ${t.lastName} · ${t.specialty}${t.active ? "" : " (deshabilitado)"}`,
  }));

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EquipmentFormValues>({
    defaultValues: equipmentToEdit
      ? buildEditValues(equipmentToEdit)
      : buildCreateValues(suggestedId, defaultTechnicianId),
    mode: "onSubmit",
  });

  // Bloquea el scroll de la página mientras el formulario está abierto
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Foco inicial dentro del formulario y devolución del foco al cerrar
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const id = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    }, 0);
    return () => {
      window.clearTimeout(id);
      previousFocusRef.current?.focus?.();
    };
  }, []);

  // Escape cierra y Tab queda atrapado dentro del formulario
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Valores en vivo para la vista previa del precio
  const values = watch();
  const previewHours = { ...EMPTY_HOURS };
  for (const day of DAYS_OF_WEEK) {
    previewHours[day] = toNumber(values.dailyHours?.[day]);
  }
  const previewConsumption = toNumber(values.hourlyPowerConsumption);

  const previewEquipment: Equipment =
    values.type === "mechanical"
      ? {
          id: "",
          type: "mechanical",
          classification: values.classification,
          intakeDate: "",
          initialCost: toNumber(values.initialCost),
          status: "under_review",
          technicianId: "",
          dailyHours: previewHours,
        }
      : {
          id: "",
          type: "electrical",
          hourlyPowerConsumption: previewConsumption,
          intakeDate: "",
          initialCost: toNumber(values.initialCost),
          status: "under_review",
          technicianId: "",
          dailyHours: previewHours,
        };

  const { totalHours, surcharge, finalPrice } = calculateEquipmentPrice(
    previewEquipment,
    hourlyRate,
  );
  const roundedHours = Number(totalHours.toFixed(2));
  const surchargeLabel =
    values.type === "mechanical"
      ? `Recargo (5 % × ${roundedHours} h × $${hourlyRate})`
      : `Recargo (6 % × ${roundedHours} h × ${previewConsumption} kW)`;

  const hoursError = DAYS_OF_WEEK.map(
    (day) => errors.dailyHours?.[day]?.message,
  ).find(Boolean);

  const validateDayHours = (value: number) => {
    if (Number.isNaN(value)) return "Las horas de cada día son obligatorias.";
    if (value < 0) return "Las horas no pueden ser negativas.";
    if (value > MAX_DAILY_HOURS)
      return `Un día no puede tener más de ${MAX_DAILY_HOURS} horas.`;
    return true;
  };

  const onValidSubmit = (data: EquipmentFormValues) => {
    setServerError(null);

    const base = {
      // El prefijo EQ- es fijo; el usuario solo elige la parte numérica.
      id: `EQ-${data.idSuffix.trim()}`,
      intakeDate: data.intakeDate,
      ...(data.status === "delivered"
        ? { deliveryDate: data.deliveryDate }
        : {}),
      initialCost: data.initialCost,
      status: data.status,
      technicianId: data.technicianId,
      dailyHours: { ...data.dailyHours },
    };

    const newEquipment: Equipment =
      data.type === "mechanical"
        ? { ...base, type: "mechanical", classification: data.classification }
        : {
            ...base,
            type: "electrical",
            hourlyPowerConsumption: data.hourlyPowerConsumption,
          };

    const submitError = onSubmitEquipment(newEquipment);
    if (submitError) {
      setServerError(submitError);
      return;
    }

    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 dark:bg-black/70 animate-fade-in">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-form-title"
        className="max-h-[calc(100vh-2rem)] w-full max-w-2xl space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-scale-in transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-2xl dark:shadow-teal-950/60"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-teal-900/50">
          <div>
            <h2
              id="equipment-form-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {isEditing
                ? `Editar equipo ${equipmentToEdit.id}`
                : "Nuevo equipo"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? "Modifica los datos del equipo"
                : "Registrar un equipo recibido en el taller"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="rounded-lg p-1.5 text-red-500 transition-colors duration-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 cursor-pointer dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300 dark:focus:ring-red-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {serverError}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onValidSubmit)}
          noValidate
          className="space-y-4"
        >
          {/* Tipo de equipo, con una pastilla que se desliza entre las dos opciones */}
          <fieldset>
            <legend className={`${LABEL_CLASS} mb-1`}>Tipo de equipo</legend>
            <div className="relative grid grid-cols-2 rounded-xl border border-slate-300 bg-slate-100 p-1 dark:border-teal-800 dark:bg-teal-900/40">
              <span
                aria-hidden="true"
                style={{
                  width: "calc((100% - 0.5rem) / 2)",
                  transform:
                    values.type === "electrical"
                      ? "translateX(100%)"
                      : "translateX(0)",
                }}
                className="absolute inset-y-1 left-1 rounded-lg bg-amber-500 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none"
              />
              {TYPE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="relative z-10 cursor-pointer"
                >
                  <input
                    type="radio"
                    value={option.value}
                    {...register("type")}
                    className="peer sr-only"
                  />
                  <span className="block rounded-lg px-3 py-2 text-center text-sm font-semibold text-slate-600 transition-colors duration-300 peer-checked:text-slate-950 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-500/50 dark:text-slate-300 dark:peer-checked:text-slate-950">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* ID con prefijo fijo EQ- */}
            <div className="space-y-1">
              <label htmlFor="equipment-id" className={LABEL_CLASS}>
                ID
              </label>
              <div
                className={prefixedInputWrapperClass(
                  !!errors.idSuffix,
                  isEditing,
                )}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex select-none items-center border-r border-slate-200 bg-slate-50 px-3 font-mono text-xs font-semibold text-slate-500 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-400"
                >
                  EQ-
                </span>
                <input
                  id="equipment-id"
                  type="text"
                  inputMode="numeric"
                  placeholder="004"
                  autoComplete="off"
                  maxLength={MAX_ID_DIGITS}
                  readOnly={isEditing}
                  aria-invalid={!!errors.idSuffix}
                  aria-describedby={
                    errors.idSuffix ? "equipment-id-error" : undefined
                  }
                  {...register("idSuffix", {
                    validate: (value) => {
                      const trimmed = value.trim();
                      if (!trimmed) return "El ID es obligatorio.";
                      if (!/^\d+$/.test(trimmed))
                        return "El ID solo puede contener números después de EQ-.";
                      if (trimmed.length > MAX_ID_DIGITS)
                        return `El ID puede tener como máximo ${MAX_ID_DIGITS} dígitos.`;
                      return true;
                    },
                  })}
                  className={`w-full bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none dark:placeholder:text-slate-500 ${
                    isEditing ? "cursor-not-allowed" : ""
                  }`}
                />
              </div>
              {errors.idSuffix && (
                <p
                  id="equipment-id-error"
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  {errors.idSuffix.message}
                </p>
              )}
            </div>

            {/* Fecha de ingreso */}
            <div className="space-y-1">
              <label htmlFor="equipment-intake" className={LABEL_CLASS}>
                Fecha de ingreso
              </label>
              <input
                id="equipment-intake"
                type="date"
                aria-invalid={!!errors.intakeDate}
                {...register("intakeDate", {
                  required: "La fecha de ingreso es obligatoria.",
                })}
                className={inputClass(!!errors.intakeDate)}
              />
              <FieldError message={errors.intakeDate?.message} />
            </div>

            {/* Costo inicial */}
            <div className="space-y-1">
              <label htmlFor="equipment-cost" className={LABEL_CLASS}>
                Costo inicial ($)
              </label>
              <input
                id="equipment-cost"
                type="number"
                min={0}
                step="0.01"
                aria-invalid={!!errors.initialCost}
                {...register("initialCost", {
                  valueAsNumber: true,
                  validate: (value) => {
                    if (Number.isNaN(value))
                      return "El costo inicial es obligatorio.";
                    if (value < 0) return "El costo no puede ser negativo.";
                    return true;
                  },
                })}
                className={inputClass(!!errors.initialCost)}
              />
              <FieldError message={errors.initialCost?.message} />
            </div>

            {/* Clasificación (mecánico) o consumo (eléctrico), con animación al cambiar */}
            {values.type === "mechanical" ? (
              <div key="classification" className={ENTER_ANIMATION}>
                <Controller
                  name="classification"
                  control={control}
                  render={({ field }) => (
                    <Select
                      id="equipment-class"
                      label="Clasificación"
                      value={field.value}
                      options={CLASSIFICATION_OPTIONS}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
            ) : (
              <div key="consumption" className={`space-y-1 ${ENTER_ANIMATION}`}>
                <label htmlFor="equipment-power" className={LABEL_CLASS}>
                  Consumo por hora (kW)
                </label>
                <input
                  id="equipment-power"
                  type="number"
                  min={0}
                  step="0.1"
                  aria-invalid={!!errors.hourlyPowerConsumption}
                  {...register("hourlyPowerConsumption", {
                    valueAsNumber: true,
                    validate: (value, formValues) => {
                      if (formValues.type !== "electrical") return true;
                      if (Number.isNaN(value))
                        return "El consumo es obligatorio.";
                      if (value <= 0) return "El consumo debe ser mayor a 0.";
                      return true;
                    },
                  })}
                  className={inputClass(!!errors.hourlyPowerConsumption)}
                />
                <FieldError message={errors.hourlyPowerConsumption?.message} />
              </div>
            )}

            {/* Técnico asignado */}
            <div className="space-y-1">
              <Controller
                name="technicianId"
                control={control}
                rules={{ required: "Selecciona un técnico." }}
                render={({ field }) => (
                  <Select
                    id="equipment-technician"
                    label="Técnico asignado"
                    value={field.value}
                    options={technicianOptions}
                    onChange={field.onChange}
                    placeholder={
                      availableTechnicians.length === 0
                        ? "Sin técnicos activos"
                        : "Selecciona un técnico"
                    }
                    hasError={!!errors.technicianId}
                    disabled={availableTechnicians.length === 0}
                  />
                )}
              />
              <FieldError message={errors.technicianId?.message} />
              {availableTechnicians.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Habilita un técnico en la sección Técnicos para poder asignar
                  equipos.
                </p>
              )}
            </div>

            {/* Estado */}
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select
                  id="equipment-status"
                  label="Estado"
                  value={field.value}
                  options={STATUS_SELECT_OPTIONS}
                  onChange={field.onChange}
                />
              )}
            />

            {/* Fecha de entrega (solo si está entregado) */}
            {values.status === "delivered" && (
              <div className={`space-y-1 ${ENTER_ANIMATION}`}>
                <label htmlFor="equipment-delivery" className={LABEL_CLASS}>
                  Fecha de entrega
                </label>
                <input
                  id="equipment-delivery"
                  type="date"
                  aria-invalid={!!errors.deliveryDate}
                  {...register("deliveryDate", {
                    validate: (value, formValues) => {
                      if (formValues.status !== "delivered") return true;
                      if (!value) return "La fecha de entrega es obligatoria.";
                      if (value < formValues.intakeDate)
                        return "No puede ser anterior a la fecha de ingreso.";
                      return true;
                    },
                  })}
                  className={inputClass(!!errors.deliveryDate)}
                />
                <FieldError message={errors.deliveryDate?.message} />
              </div>
            )}
          </div>

          {/* Horas por día */}
          <fieldset>
            <legend className={`${LABEL_CLASS} mb-1`}>Horas por día</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {DAYS_OF_WEEK.map((day) => (
                <div key={day} className="space-y-1 text-center">
                  <label
                    htmlFor={`equipment-hours-${day}`}
                    className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {DAY_LABELS[day]}
                  </label>
                  <input
                    id={`equipment-hours-${day}`}
                    type="number"
                    min={0}
                    max={MAX_DAILY_HOURS}
                    step="0.5"
                    aria-invalid={!!errors.dailyHours?.[day]}
                    {...register(`dailyHours.${day}` as const, {
                      valueAsNumber: true,
                      validate: validateDayHours,
                    })}
                    className={`${inputClass(!!errors.dailyHours?.[day])} text-center`}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1">
              <FieldError message={hoursError} />
            </div>
          </fieldset>

          {/* Vista previa del precio */}
          <div className="space-y-1.5 rounded-xl bg-slate-100 px-4 py-3.5 text-sm text-slate-700 transition-colors duration-300 dark:bg-teal-900/60 dark:text-slate-200">
            <div className="flex items-center justify-between">
              <span>Horas totales</span>
              <span>{roundedHours} h</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Costo inicial</span>
              <span>${toNumber(values.initialCost).toFixed(2)}</span>
            </div>
            <div
              key={values.type}
              className={`flex items-center justify-between ${ENTER_ANIMATION}`}
            >
              <span>{surchargeLabel}</span>
              <span>+ ${surcharge.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 dark:border-teal-800">
              <span>Precio final</span>
              <span>${finalPrice.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-teal-900/50">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus:ring-amber-400/60"
            >
              {isEditing ? "Guardar cambios" : "Guardar equipo"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
