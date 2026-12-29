import type { UseFormRegister } from "react-hook-form";
import type { EquipmentFormValues } from "./equipmentFormValues";

const TYPE_OPTIONS = [
  { value: "mechanical", label: "Mecánico" },
  { value: "electrical", label: "Eléctrico" },
] as const;

const LABEL_CLASS =
  "block text-xs font-semibold text-slate-700 dark:text-slate-300";

interface EquipmentTypeToggleProps {
  value: EquipmentFormValues["type"];
  disabled: boolean;
  register: UseFormRegister<EquipmentFormValues>;
}

export function EquipmentTypeToggle({
  value,
  disabled,
  register,
}: EquipmentTypeToggleProps) {
  return (
    <fieldset>
      <legend className={`${LABEL_CLASS} mb-1`}>Tipo de equipo</legend>
      <div className="relative grid grid-cols-2 rounded-xl border border-slate-300 bg-slate-100 p-1 dark:border-teal-800 dark:bg-teal-900/40">
        <span
          aria-hidden="true"
          style={{
            width: "calc((100% - 0.5rem) / 2)",
            transform:
              value === "electrical" ? "translateX(100%)" : "translateX(0)",
          }}
          className="absolute inset-y-1 left-1 rounded-lg bg-amber-500 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none"
        />
        {TYPE_OPTIONS.map((option) => (
          <label key={option.value} className="relative z-10 cursor-pointer">
            <input
              type="radio"
              value={option.value}
              {...register("type")}
              disabled={disabled}
              className="peer sr-only"
            />
            <span className="block rounded-lg px-3 py-2 text-center text-sm font-semibold text-slate-600 transition-colors duration-300 peer-checked:text-slate-950 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-500/50 dark:text-slate-300 dark:peer-checked:text-slate-950">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
