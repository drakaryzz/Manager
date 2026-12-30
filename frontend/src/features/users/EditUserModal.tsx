import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select } from "@/components/ui/Select";
import { ROLE_LABELS, updateUser, type Role, type User } from "./usersService";

interface Fields {
  password: string;
  confirm: string;
}

// Se monta solo cuando está abierto, así el formulario siempre empieza con el rol actual
export function EditUserModal({
  user,
  onClose,
  onUpdated,
}: {
  user: User;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [role, setRole] = useState<Role>(user.role);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Fields>();

  const submit = async ({ password }: Fields) => {
    try {
      const payload: { role: Role; password?: string } = { role };
      if (password.trim() !== "") payload.password = password;
      await updateUser(user.username, payload);
      onUpdated();
    } catch (err) {
      setError("root", {
        message:
          err instanceof Error
            ? err.message
            : "No se pudo actualizar el usuario.",
      });
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="edit-user-title"
      className="max-w-lg space-y-4"
    >
      <h2
        id="edit-user-title"
        className="text-lg font-bold text-slate-900 dark:text-white"
      >
        Editar usuario{" "}
        <span className="text-amber-600 dark:text-amber-400">
          {user.username}
        </span>
      </h2>
      {errors.root && <Alert>{errors.root.message}</Alert>}
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <Select
          id="edit-role"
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
          id="edit-password"
          label="Nueva contraseña (opcional)"
          autoComplete="new-password"
          placeholder="Dejar en blanco para no cambiar"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordInput
          compact
          id="edit-confirm"
          label="Confirmar nueva contraseña"
          autoComplete="new-password"
          placeholder="Repite la nueva contraseña"
          error={errors.confirm?.message}
          {...register("confirm", {
            validate: (v, all) => {
              if (!all.password) return true;
              return v === all.password || "Las contraseñas no coinciden.";
            },
          })}
        />
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="submit"
            isLoading={isSubmitting}
            loadingText="Guardando..."
          >
            Guardar cambios
          </Button>
        </div>
      </form>
    </Modal>
  );
}
