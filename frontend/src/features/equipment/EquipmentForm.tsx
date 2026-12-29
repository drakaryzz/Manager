import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { DatePicker } from "@/components/ui/DatePicker";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { X } from "lucide-react";
import type { Equipment, EquipmentStatus } from "@/types/equipment";
import type { Technician } from "@/types/technician.ts";
import { Select, type SelectOption } from "@/components/ui/Select";
import { STATUS_CONFIG } from "./equipmentStatus";
import { getSpecialtyLabel } from "@/features/technicians/techniciansService";
import {
  buildCreateValues,
  buildEditValues,
  toEquipment,
  type EquipmentFormValues,
} from "./equipmentFormValues";
import { EquipmentTypeToggle } from "./EquipmentTypeToggle";
import { FieldError } from "./FieldError";
import { DailyHoursFields } from "./DailyHoursFields";
import { PricePreview } from "./PricePreview";

interface EquipmentFormProps {
  isOpen: boolean;
  equipmentToEdit: Equipment | null;
  suggestedId: string;
  technicians: Technician[];
  hourlyRate: number;
  onClose: () => void;
  onSubmitEquipment: (equipment: Equipment) => Promise<string | null>;
}

const ID_SUFFIX_LENGTH = 5;

const CLASSIFICATION_OPTIONS: SelectOption[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "C", label: "C" },
];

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

const ENTER_ANIMATION = "animate-field-in motion-reduce:animate-none";

export function EquipmentForm(props: EquipmentFormProps) {
  if (!props.isOpen) return null;
  return <EquipmentFormDialog {...props} />;
}

function EquipmentFormDialog({
  equipmentToEdit,
  suggestedId,
  technicians,
  hourlyRate,
  onClose,
  onSubmitEquipment,
}: EquipmentFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const isEditing = equipmentToEdit !== null;

  const availableTechnicians = technicians.filter(
    (t) => t.active || t.id === equipmentToEdit?.technicianId,
  );
  const defaultTechnicianId = technicians.find((t) => t.active)?.id ?? "";

  const technicianOptions: SelectOption[] = availableTechnicians.map((t) => ({
    value: t.id,
    label: `${t.name} ${t.lastName} · ${getSpecialtyLabel(t.specialty)}${t.active ? "" : " (deshabilitado)"}`,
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

  const values = watch();

  const createPrefix = values.type === "electrical" ? "ELE" : "MEC";

  const originalIdMatch = equipmentToEdit
    ? /^(EQ|MEC|ELE)(-?)(\d+)$/i.exec(equipmentToEdit.id.trim())
    : null;

  const editPrefix = originalIdMatch
    ? `${originalIdMatch[1].toUpperCase()}${originalIdMatch[2]}`
    : "";

  const prefixToShow = isEditing ? editPrefix : createPrefix;

  const onValidSubmit = async (data: EquipmentFormValues) => {
    setServerError(null);

    const prefix = data.type === "electrical" ? "ELE" : "MEC";
    const id = equipmentToEdit?.id ?? `${prefix}${data.idSuffix.trim()}`;

    const submitError = await onSubmitEquipment(toEquipment(data, id));
    if (submitError) {
      setServerError(submitError);
      return;
    }

    onClose();
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="equipment-form-title"
      className="max-w-2xl space-y-5"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-teal-900/50">
        <div>
          <h2
            id="equipment-form-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {isEditing ? `Editar equipo ${equipmentToEdit.id}` : "Nuevo equipo"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEditing
              ? "Modifica los datos del equipo"
              : "Registrar un equipo recibido en el taller"}
          </p>
        </div>
        <IconButton
          tone="danger"
          onClick={onClose}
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
        <EquipmentTypeToggle
          value={values.type}
          disabled={isEditing}
          register={register}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            compact
            id="equipment-id"
            label="ID"
            prefixText={prefixToShow}
            inputMode="numeric"
            placeholder="00001"
            autoComplete="off"
            maxLength={isEditing ? undefined : ID_SUFFIX_LENGTH}
            readOnly={isEditing}
            className="read-only:cursor-not-allowed read-only:opacity-60"
            error={errors.idSuffix?.message}
            {...register("idSuffix", {
              validate: (value) => {
                if (isEditing) return true;

                const trimmed = value.trim();
                if (!trimmed) return "El ID es obligatorio.";
                if (!/^\d{5}$/.test(trimmed))
                  return "El ID debe tener exactamente 5 números (ej. 00001).";
                return true;
              },
            })}
          />

          <Controller
            name="intakeDate"
            control={control}
            rules={{
              required: "La fecha de ingreso es obligatoria.",
            }}
            render={({ field }) => (
              <DatePicker
                id="equipment-intake"
                label="Fecha de ingreso"
                value={field.value}
                onChange={field.onChange}
                error={errors.intakeDate?.message}
              />
            )}
          />

          <Input
            compact
            id="equipment-cost"
            label="Costo inicial ($)"
            type="number"
            min={0}
            step="0.01"
            error={errors.initialCost?.message}
            {...register("initialCost", {
              valueAsNumber: true,
              validate: (value) => {
                if (Number.isNaN(value))
                  return "El costo inicial es obligatorio.";
                if (value < 0) return "El costo no puede ser negativo.";
                return true;
              },
            })}
          />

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
            <div key="consumption" className={ENTER_ANIMATION}>
              <Input
                compact
                id="equipment-power"
                label="Consumo por hora (kW)"
                type="number"
                min={0}
                step="0.1"
                error={errors.hourlyPowerConsumption?.message}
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
              />
            </div>
          )}

          <div className="space-y-1">
            <Controller
              name="technicianId"
              control={control}
              rules={{ required: "Selecciona un técnico." }}
              render={({ field }) => (
                <SearchableSelect
                  id="equipment-technician"
                  label="Técnico asignado"
                  value={field.value}
                  options={technicianOptions}
                  onChange={field.onChange}
                  emptyMessage="No hay técnicos que coincidan."
                  placeholder={
                    availableTechnicians.length === 0
                      ? "Sin técnicos activos"
                      : "Buscar por nombre o ID…"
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

          {values.status === "delivered" && (
            <div className={ENTER_ANIMATION}>
              <Controller
                name="deliveryDate"
                control={control}
                rules={{
                  validate: (value, formValues) => {
                    if (formValues.status !== "delivered") return true;
                    if (!value) return "La fecha de entrega es obligatoria.";
                    if (value < formValues.intakeDate)
                      return "No puede ser anterior a la fecha de ingreso.";
                    return true;
                  },
                }}
                render={({ field }) => (
                  <DatePicker
                    id="equipment-delivery"
                    label="Fecha de entrega"
                    value={field.value}
                    onChange={field.onChange}
                    min={values.intakeDate}
                    error={errors.deliveryDate?.message}
                  />
                )}
              />
            </div>
          )}
        </div>

        <DailyHoursFields register={register} errors={errors.dailyHours} />

        <PricePreview values={values} hourlyRate={hourlyRate} />

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-teal-900/50">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="submit"
            isLoading={isSubmitting}
            loadingText="Guardando..."
          >
            {isEditing ? "Guardar cambios" : "Guardar equipo"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
