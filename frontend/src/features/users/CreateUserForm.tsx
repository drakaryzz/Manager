import { useState } from "react";
import { useForm } from "react-hook-form";
import { createUser, type UserCreate } from "./userService";

interface Props {
  onSuccess?: () => void;
}

export function CreateUserForm({ onSuccess }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UserCreate>();

  const onSubmit = async (data: UserCreate) => {
    setError(null);
    setSuccess(null);

    try {
      await createUser(data);
      setSuccess(`Usuario '${data.username}' creado exitosamente`);
      reset();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear usuario");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <h2 className="text-xl font-bold">Crear Nuevo Usuario</h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
          {success}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">Usuario</label>
        <input
          {...register("username", {
            required: "El usuario es obligatorio",
            minLength: { value: 3, message: "Mínimo 3 caracteres" },
            maxLength: { value: 20, message: "Máximo 20 caracteres" },
            pattern: {
              value: /^[A-Za-z0-9_.-]+$/,
              message: "Solo letras, números, _ . -",
            },
          })}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="nombre_usuario"
        />
        {errors.username && (
          <p className="text-red-500 text-sm mt-1">{errors.username.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Contraseña</label>
        <input
          type="password"
          {...register("password", {
            required: "La contraseña es obligatoria",
            minLength: { value: 8, message: "Mínimo 8 caracteres" },
            maxLength: { value: 128, message: "Máximo 128 caracteres" },
          })}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {errors.password && (
          <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Rol</label>
        <select
          {...register("role", { required: "El rol es obligatorio" })}
          className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="user">Usuario</option>
          <option value="admin">Administrador</option>
        </select>
        {errors.role && (
          <p className="text-red-500 text-sm mt-1">{errors.role.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? "Creando..." : "Crear Usuario"}
      </button>
    </form>
  );
}