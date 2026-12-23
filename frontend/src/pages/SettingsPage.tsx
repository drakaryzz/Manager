import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CheckCircle2, Save } from "lucide-react";
import type { Workshop } from "@/types/workshop";

interface SettingsPageProps {
  workshop: Workshop;
  onSave: (workshop: Workshop) => void;
}

const MAX_HOURLY_RATE = 10000;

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

export function SettingsPage({ workshop, onSave }: SettingsPageProps) {
  const [wasSaved, setWasSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Workshop>({
    defaultValues: workshop,
    mode: "onSubmit",
  });

  // Oculta el mensaje de "guardado" en cuanto el usuario vuelve a editar
  useEffect(() => {
    if (isDirty) setWasSaved(false);
  }, [isDirty]);

  const onValidSubmit = (data: Workshop) => {
    onSave(data);
    // Los valores guardados pasan a ser la nueva base del formulario
    reset({
      name: data.name.trim(),
      address: data.address.trim(),
      hourlyRate: data.hourlyRate,
    });
    setWasSaved(true);
  };

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-4">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Configuración
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Datos generales del taller. La tarifa por hora se usa para calcular
            los precios.
          </p>
        </header>

        <form
          onSubmit={handleSubmit(onValidSubmit)}
          noValidate
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40"
        >
          {wasSaved && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Cambios guardados correctamente.</span>
            </div>
          )}

          <div className="space-y-1">
            <label
              htmlFor="workshop-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nombre del taller
            </label>
            <input
              id="workshop-name"
              type="text"
              autoComplete="off"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "workshop-name-error" : undefined}
              {...register("name", {
                required: "El nombre es obligatorio.",
                maxLength: { value: 60, message: "Máximo 60 caracteres." },
                validate: (value) =>
                  value.trim().length > 0 || "El nombre no puede estar vacío.",
              })}
              className={inputClass(!!errors.name)}
            />
            {errors.name && (
              <p
                id="workshop-name-error"
                className="text-xs text-red-600 dark:text-red-400"
              >
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="workshop-address"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Dirección
            </label>
            <input
              id="workshop-address"
              type="text"
              autoComplete="off"
              aria-invalid={!!errors.address}
              aria-describedby={
                errors.address ? "workshop-address-error" : undefined
              }
              {...register("address", {
                required: "La dirección es obligatoria.",
                maxLength: { value: 100, message: "Máximo 100 caracteres." },
                validate: (value) =>
                  value.trim().length > 0 ||
                  "La dirección no puede estar vacía.",
              })}
              className={inputClass(!!errors.address)}
            />
            {errors.address && (
              <p
                id="workshop-address-error"
                className="text-xs text-red-600 dark:text-red-400"
              >
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="workshop-hourly-rate"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tarifa por hora ($)
            </label>
            <input
              id="workshop-hourly-rate"
              type="number"
              min={0}
              step="0.01"
              aria-invalid={!!errors.hourlyRate}
              aria-describedby={
                errors.hourlyRate ? "workshop-hourly-rate-error" : undefined
              }
              {...register("hourlyRate", {
                valueAsNumber: true,
                validate: (value) => {
                  if (Number.isNaN(value)) return "La tarifa es obligatoria.";
                  if (value <= 0) return "La tarifa debe ser mayor a 0.";
                  if (value > MAX_HOURLY_RATE)
                    return `La tarifa no puede superar ${MAX_HOURLY_RATE}.`;
                  return true;
                },
              })}
              className={inputClass(!!errors.hourlyRate)}
            />
            {errors.hourlyRate && (
              <p
                id="workshop-hourly-rate-error"
                className="text-xs text-red-600 dark:text-red-400"
              >
                {errors.hourlyRate.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-teal-900/50">
            <button
              type="button"
              onClick={() => reset(workshop)}
              disabled={!isDirty}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer dark:border-teal-800 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
            >
              Descartar cambios
            </button>
            <button
              type="submit"
              disabled={!isDirty}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus:ring-amber-400/60"
            >
              <Save className="h-4 w-4" />
              <span>Guardar cambios</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
