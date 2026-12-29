import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { DAYS_OF_WEEK, type DayOfWeek } from "@/types/equipment";
import type { EquipmentFormValues } from "./equipmentFormValues";
import { FieldError } from "./FieldError";

const MAX_DAILY_HOURS = 24;

const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: "Lun",
  tuesday: "Mar",
  wednesday: "Mié",
  thursday: "Jue",
  friday: "Vie",
  saturday: "Sáb",
  sunday: "Dom",
};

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

function validateDayHours(value: number) {
  if (Number.isNaN(value)) return "Las horas de cada día son obligatorias.";
  if (value < 0) return "Las horas no pueden ser negativas.";
  if (value > MAX_DAILY_HOURS)
    return `Un día no puede tener más de ${MAX_DAILY_HOURS} horas.`;
  return true;
}

interface DailyHoursFieldsProps {
  register: UseFormRegister<EquipmentFormValues>;
  errors: FieldErrors<EquipmentFormValues>["dailyHours"];
}

export function DailyHoursFields({ register, errors }: DailyHoursFieldsProps) {
  const hoursError = DAYS_OF_WEEK.map((day) => errors?.[day]?.message).find(
    Boolean,
  );

  return (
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
              aria-invalid={!!errors?.[day]}
              {...register(`dailyHours.${day}` as const, {
                valueAsNumber: true,
                validate: validateDayHours,
              })}
              className={`${inputClass(!!errors?.[day])} text-center`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1">
        <FieldError message={hoursError} />
      </div>
    </fieldset>
  );
}
