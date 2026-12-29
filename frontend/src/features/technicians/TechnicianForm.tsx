import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import type { Technician } from "@/types/technician.ts";
import { Select } from "@/components/ui/Select";
import { SPECIALTY_OPTIONS } from "./techniciansService";

interface TechnicianFormProps {
  isOpen: boolean;
  technicianToEdit: Technician | null;
  onClose: () => void;
  onSubmitTechnician: (technician: Technician) => Promise<string | null>;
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

const MAX_WEEKLY_HOURS = 168;

function buildValues(technician: Technician | null): TechnicianFormValues {
  if (!technician) return DEFAULT_VALUES;
  const { id, ...rest } = technician;
  return { ...rest, idSuffix: id.replace(/^TEC/i, "") };
}

export function TechnicianForm({
  isOpen,
  technicianToEdit,
  onClose,
  onSubmitTechnician,
}: TechnicianFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = technicianToEdit !== null;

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
      reset(buildValues(technicianToEdit));
      setServerError(null);
    }
  }, [isOpen, technicianToEdit, reset]);

  const onValidSubmit = async (data: TechnicianFormValues) => {
    setServerError(null);

    // TODO(ID-BACKEND): Discusión pendiente con el backend sobre el ID.
    // Se construye como TEC00001 (3 letras + 5 dígitos).
    const technician: Technician = {
      id: technicianToEdit?.id ?? `TEC${data.idSuffix.trim()}`,
      name: data.name.trim(),
      lastName: data.lastName.trim(),
      specialty: data.specialty.trim(),
      maxWeeklyHours: data.maxWeeklyHours,
      active: data.active,
    };

    const submitError = await onSubmitTechnician(technician);
    if (submitError) {
      setServerError(submitError);
      return;
    }

    reset(DEFAULT_VALUES);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      labelledBy="technician-form-title"
      className="max-w-lg space-y-5"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-teal-900/50">
        <div>
          <h2
            id="technician-form-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {isEditing ? "Editar técnico" : "Nuevo técnico"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEditing
              ? "Actualizar los datos del técnico"
              : "Crear un registro de técnico"}
          </p>
        </div>
        <IconButton
          tone="danger"
          onClick={handleClose}
          aria-label="Cerrar formulario"
        >
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      {serverError && <Alert>{serverError}</Alert>}

      <form
        onSubmit={handleSubmit(onValidSubmit)}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            compact
            id="technician-id"
            label="ID"
            prefixText="TEC"
            inputMode="numeric"
            placeholder="00001"
            autoComplete="off"
            maxLength={5}
            readOnly={isEditing}
            className="read-only:cursor-not-allowed read-only:opacity-60"
            error={errors.idSuffix?.message}
            {...register("idSuffix", {
              validate: (value) => {
                if (isEditing) return true;
                const trimmed = value.trim();
                if (!trimmed) return "El ID no puede estar vacío.";
                if (!/^\d{5}$/.test(trimmed))
                  return "El ID debe tener exactamente 5 números (ej. 00001).";
                return true;
              },
            })}
          />
          <Input
            compact
            id="technician-max-hours"
            label="Horas máximas semanales"
            type="number"
            min={1}
            max={MAX_WEEKLY_HOURS}
            step={1}
            error={errors.maxWeeklyHours?.message}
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
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            compact
            id="technician-name"
            label="Nombre"
            placeholder="Carlos"
            autoComplete="off"
            error={errors.name?.message}
            {...register("name", {
              required: "El nombre es obligatorio.",
              maxLength: { value: 60, message: "Máximo 60 caracteres." },
              validate: (value) =>
                value.trim().length > 0 || "El nombre no puede estar vacío.",
            })}
          />
          <Input
            compact
            id="technician-last-name"
            label="Apellido"
            placeholder="Mendoza"
            autoComplete="off"
            error={errors.lastName?.message}
            {...register("lastName", {
              required: "El apellido es obligatorio.",
              maxLength: { value: 60, message: "Máximo 60 caracteres." },
              validate: (value) =>
                value.trim().length > 0 || "El apellido no puede estar vacío.",
            })}
          />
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
          <Button variant="secondary" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="submit"
            isLoading={isSubmitting}
            loadingText="Guardando..."
          >
            {isEditing ? "Guardar cambios" : "Crear"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
