import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select } from "@/components/ui/Select";
import { createUser, ROLE_LABELS, type Role } from "./usersService";

const PERMISSIONS = [
  "Ver resumen",
  "Ver reportes",
  "Exportar reportes",
  "Ver equipos",
  "Crear equipos",
  "Editar equipos",
  "Ver técnicos",
  "Gestionar técnicos",
  "Cambiar tarifa",
  "Gestionar usuarios",
  "Ver actividad",
];

interface Fields {
  username: string;
  password: string;
  confirm: string;
}

// Se monta solo cuando está abierto, así el formulario siempre empieza vacío
export function NewUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [role, setRole] = useState<Role>("user");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Fields>();

  const submit = async ({ username, password }: Fields) => {
    try {
      await createUser({ username: username.trim(), password, role });
      onCreated();
    } catch (err) {
      setError("root", {
        message:
          err instanceof Error ? err.message : "No se pudo crear el usuario.",
      });
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="new-user-title"
      className="max-w-lg space-y-4"
    >
      <h2
        id="new-user-title"
        className="text-lg font-bold text-slate-900 dark:text-white"
      >
        Nuevo usuario
      </h2>
      {errors.root && <Alert>{errors.root.message}</Alert>}
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <Input
          compact
          id="new-username"
          label="Nombre de usuario"
          autoComplete="off"
          error={errors.username?.message}
          {...register("username", {
            validate: (v) => v.trim() !== "" || "Ingresa el nombre.",
          })}
        />
        <Select
          id="new-role"
          label="Rol"
          value={role}
          onChange={(v) => setRole(v as Role)}
          options={Object.entries(ROLE_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <PasswordInput
          compact
          id="new-password"
          label="Contraseña"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password", { required: "Ingresa la contraseña." })}
        />
        <PasswordInput
          compact
          id="new-confirm"
          label="Confirmar contraseña"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm", {
            validate: (v, all) =>
              v === all.password || "Las contraseñas no coinciden.",
          })}
        />
        <label className="flex items-center gap-2 text-xs text-slate-500 opacity-60 dark:text-slate-400">
          <input type="checkbox" disabled />
          Pedir cambio de contraseña en el primer ingreso (aún no disponible)
        </label>
        <fieldset
          disabled
          className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-3 text-xs text-slate-500 opacity-60 dark:border-teal-800 dark:text-slate-400"
        >
          <legend className="px-1 font-semibold">
            Permisos (aún no disponible)
          </legend>
          {PERMISSIONS.map((name) => (
            <label key={name} className="flex items-center gap-2">
              <input type="checkbox" />
              {name}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="submit"
            isLoading={isSubmitting}
            loadingText="Creando..."
          >
            Crear usuario
          </Button>
        </div>
      </form>
    </Modal>
  );
}
