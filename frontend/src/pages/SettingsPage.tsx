import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Save } from "lucide-react";
import type { Workshop } from "@/types/workshop";

interface SettingsPageProps {
  workshop: Workshop;
  onSave: (workshop: Workshop) => void;
}

const MAX_HOURLY_RATE = 10000;

import { SessionCard } from "@/features/session/session";
import { UsersCard } from "@/features/users/UsersCard";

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
      <div className="mx-auto max-w-6xl space-y-4">
        <PageHeader
          title="Configuración"
          description="Datos generales del taller. La tarifa por hora se usa para calcular los precios."
        />

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card className="p-6">
            <form
              onSubmit={handleSubmit(onValidSubmit)}
              noValidate
              className="space-y-5"
            >
              {wasSaved && (
                <Alert tone="success">Cambios guardados correctamente.</Alert>
              )}

              <Input
                compact
                id="workshop-name"
                label="Nombre del taller"
                autoComplete="off"
                error={errors.name?.message}
                {...register("name", {
                  required: "El nombre es obligatorio.",
                  maxLength: { value: 60, message: "Máximo 60 caracteres." },
                  validate: (value) =>
                    value.trim().length > 0 ||
                    "El nombre no puede estar vacío.",
                })}
              />

              <Input
                compact
                id="workshop-address"
                label="Dirección"
                autoComplete="off"
                error={errors.address?.message}
                {...register("address", {
                  required: "La dirección es obligatoria.",
                  maxLength: { value: 100, message: "Máximo 100 caracteres." },
                  validate: (value) =>
                    value.trim().length > 0 ||
                    "La dirección no puede estar vacía.",
                })}
              />

              <Input
                compact
                id="workshop-hourly-rate"
                label="Tarifa por hora ($)"
                type="number"
                min={0}
                step="0.01"
                error={errors.hourlyRate?.message}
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
              />

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-teal-900/50">
                <Button
                  variant="secondary"
                  onClick={() => reset(workshop)}
                  disabled={!isDirty}
                >
                  Descartar cambios
                </Button>
                <Button type="submit" variant="submit" disabled={!isDirty}>
                  <Save className="h-4 w-4" />
                  <span>Guardar cambios</span>
                </Button>
              </div>
            </form>
          </Card>
          <div className="space-y-4">
            <SessionCard />
            <Card className="space-y-2 p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Actividad reciente
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Aún no disponible: falta el endpoint en el backend.
              </p>
            </Card>
          </div>
        </div>
        <UsersCard />
      </div>
    </section>
  );
}
