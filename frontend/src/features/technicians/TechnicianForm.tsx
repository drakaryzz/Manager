import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import type { Technician } from "@/types/technician.ts";
import { createPortal } from "react-dom";
import { Select, type SelectOption } from "@/components/ui/Select";

interface TechnicianFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitTechnician: (technician: Technician) => string | null;
}

interface TechnicianFormValues {
  idSuffix: string;
  name: string;
  lastName: string;
  specialty: string;
  maxWeeklyHours: number;
  active: boolean;
}

const DEFAULT_VALUES: TechnicianFormValues = {
  idSuffix: "",
  name: "",
  lastName: "",
  specialty: "",
  maxWeeklyHours: 40,
  active: true,
};

const SPECIALTY_OPTIONS: SelectOption[] = [
  { value: "Mecánica", label: "Mecánica" },
  { value: "Eléctrica", label: "Eléctrica" },
  { value: "General", label: "General" },
];

const MAX_WEEKLY_HOURS = 168;
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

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

export function TechnicianForm({
  isOpen,
  onClose,
  onSubmitTechnician,
}: TechnicianFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TechnicianFormValues>({
    defaultValues: DEFAULT_VALUES,
    mode: "onSubmit",
  });

  const handleClose = useCallback(() => {
    reset(DEFAULT_VALUES);
    setServerError(null);
    onClose();
  }, [reset, onClose]);

  useEffect(() => {
    if (isOpen) {
      reset(DEFAULT_VALUES);
      setServerError(null);
    }
  }, [isOpen, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const id = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    }, 0);
    return () => {
      window.clearTimeout(id);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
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
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const onValidSubmit = async (data: TechnicianFormValues) => {
    setServerError(null);

    const newTechnician: Technician = {
      id: `TEC-${data.idSuffix.trim()}`,
      name: data.name.trim(),
      lastName: data.lastName.trim(),
      specialty: data.specialty.trim(),
      maxWeeklyHours: data.maxWeeklyHours,
      active: data.active,
    };

    const submitError = onSubmitTechnician(newTechnician);
    if (submitError) {
      setServerError(submitError);
      return;
    }

    reset(DEFAULT_VALUES);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 dark:bg-black/70 animate-fade-in">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="technician-form-title"
        className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-scale-in transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-2xl dark:shadow-teal-950/60"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-teal-900/50">
          <div>
            <h2
              id="technician-form-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Nuevo técnico
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crear un registro de técnico para pruebas locales
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar formulario"
            className="rounded-lg p-1.5 text-red-500 transition-colors duration-200 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 cursor-pointer dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300 dark:focus:ring-red-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 transition-colors duration-200 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {serverError}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onValidSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="technician-id"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                ID
              </label>
              <div
                className={[
                  "flex w-full overflow-hidden rounded-xl border text-sm transition-colors duration-200",
                  "text-slate-900 dark:text-white",
                  "focus-within:ring-2",
                  errors.idSuffix
                    ? "border-red-400 bg-white focus-within:border-red-500 focus-within:ring-red-500/30 dark:border-red-600 dark:bg-red-950/20 dark:focus-within:border-red-500 dark:focus-within:ring-red-500/40"
                    : "border-slate-300 bg-white focus-within:border-amber-500 focus-within:ring-amber-500/30 dark:border-teal-800 dark:bg-teal-900/40 dark:focus-within:border-amber-400 dark:focus-within:ring-amber-400/40",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex select-none items-center border-r border-slate-200 bg-slate-50 px-3 font-mono text-xs font-semibold text-slate-500 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-400"
                >
                  TEC-
                </span>
                <input
                  id="technician-id"
                  type="text"
                  inputMode="numeric"
                  placeholder="004"
                  autoComplete="off"
                  maxLength={10}
                  aria-invalid={!!errors.idSuffix}
                  aria-describedby={
                    errors.idSuffix ? "technician-id-error" : undefined
                  }
                  {...register("idSuffix", {
                    required: "El ID es obligatorio.",
                    validate: (value) => {
                      const trimmed = value.trim();
                      if (!trimmed) return "El ID no puede estar vacío.";
                      if (!/^\d+$/.test(trimmed))
                        return "El ID solo puede contener números después de TEC-.";
                      if (trimmed.length > 10)
                        return "El ID puede tener como máximo 10 dígitos.";
                      return true;
                    },
                  })}
                  className="w-full bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none dark:placeholder:text-slate-500"
                />
              </div>
              {errors.idSuffix && (
                <p
                  id="technician-id-error"
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  {errors.idSuffix.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="technician-max-hours"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Horas máximas semanales
              </label>
              <input
                id="technician-max-hours"
                type="number"
                min={1}
                max={MAX_WEEKLY_HOURS}
                step={1}
                aria-invalid={!!errors.maxWeeklyHours}
                aria-describedby={
                  errors.maxWeeklyHours
                    ? "technician-max-hours-error"
                    : undefined
                }
                {...register("maxWeeklyHours", {
                  valueAsNumber: true,
                  validate: (value) => {
                    if (Number.isNaN(value))
                      return "Las horas máximas semanales son obligatorias.";
                    if (!Number.isInteger(value))
                      return "Las horas máximas deben ser un número entero.";
                    if (value <= 0)
                      return "Las horas máximas deben ser mayores a 0.";
                    if (value > MAX_WEEKLY_HOURS)
                      return `Las horas máximas no pueden superar ${MAX_WEEKLY_HOURS}.`;
                    return true;
                  },
                })}
                className={inputClass(!!errors.maxWeeklyHours)}
              />
              {errors.maxWeeklyHours && (
                <p
                  id="technician-max-hours-error"
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  {errors.maxWeeklyHours.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="technician-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Nombre
              </label>
              <input
                id="technician-name"
                type="text"
                placeholder="Carlos"
                autoComplete="off"
                aria-invalid={!!errors.name}
                aria-describedby={
                  errors.name ? "technician-name-error" : undefined
                }
                {...register("name", {
                  required: "El nombre es obligatorio.",
                  maxLength: { value: 60, message: "Máximo 60 caracteres." },
                  validate: (value) =>
                    value.trim().length > 0 ||
                    "El nombre no puede estar vacío.",
                })}
                className={inputClass(!!errors.name)}
              />
              {errors.name && (
                <p
                  id="technician-name-error"
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="technician-last-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Apellido
              </label>
              <input
                id="technician-last-name"
                type="text"
                placeholder="Mendoza"
                autoComplete="off"
                aria-invalid={!!errors.lastName}
                aria-describedby={
                  errors.lastName ? "technician-last-name-error" : undefined
                }
                {...register("lastName", {
                  required: "El apellido es obligatorio.",
                  maxLength: { value: 60, message: "Máximo 60 caracteres." },
                  validate: (value) =>
                    value.trim().length > 0 ||
                    "El apellido no puede estar vacío.",
                })}
                className={inputClass(!!errors.lastName)}
              />
              {errors.lastName && (
                <p
                  id="technician-last-name-error"
                  className="text-xs text-red-600 dark:text-red-400"
                >
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Controller
              name="specialty"
              control={control}
              rules={{ required: "La especialidad es obligatoria." }}
              render={({ field }) => (
                <Select
                  id="technician-specialty"
                  label="Especialidad"
                  value={field.value}
                  options={SPECIALTY_OPTIONS}
                  onChange={field.onChange}
                  placeholder="Seleccionar especialidad..."
                  hasError={!!errors.specialty}
                />
              )}
            />
            {errors.specialty && (
              <p
                id="technician-specialty-error"
                className="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {errors.specialty.message}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              {...register("active")}
              className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 text-amber-600 transition-colors duration-200 focus:ring-amber-500 dark:border-teal-700 dark:bg-teal-900/40 dark:text-amber-500 dark:focus:ring-amber-400"
            />
            <span>
              <span className="block font-medium text-slate-800 dark:text-slate-100">
                El técnico está activo
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Los técnicos activos pueden asignarse a órdenes de trabajo. Los
                deshabilitados no aparecerán en las listas de asignación.
              </span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-teal-900/50">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus:ring-amber-400/60"
            >
              {isSubmitting ? "Creando..." : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
