import { useForm } from "react-hook-form";
import { KeyRound, Lock, User, Wrench } from "lucide-react";
import type { LoginCredentials } from "./authTypes.ts";
import { DEMO_ADMIN_CREDENTIALS } from "./authService.ts";

interface LoginFormProps {
  onLogin: (credentials: LoginCredentials) => void;
}

// Formulario de inicio de sesión para el administrador del taller
export function LoginForm({ onLogin }: LoginFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    defaultValues: { username: "", password: "" },
  });

  // Se ejecuta solo si los campos pasan la validación
  const onValid = (data: LoginCredentials) => {
    clearErrors("root");

    try {
      onLogin(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "No se pudo iniciar sesión.";
      setError("root", { message });
    }
  };

  const handleFillDemoCredentials = () => {
    clearErrors();
    setValue("username", DEMO_ADMIN_CREDENTIALS.username);
    setValue("password", DEMO_ADMIN_CREDENTIALS.password);
  };

  return (
    <form
      onSubmit={handleSubmit(onValid)}
      noValidate
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm space-y-5"
    >
      {/* Encabezado del formulario */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Iniciar sesión</h1>
          <p className="text-xs text-slate-500">
            Acceso exclusivo para el administrador del taller
          </p>
        </div>
      </div>

      {/* Error general del login (credenciales incorrectas, etc.) */}
      {errors.root?.message && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {errors.root.message}
        </div>
      )}

      {/* Campo de usuario */}
      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-sm font-medium text-slate-700"
        >
          Usuario
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Ej. admin"
            aria-invalid={!!errors.username}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none aria-invalid:border-red-400"
            {...register("username", {
              setValueAs: (value: string) => value.trim(),
              required: "Ingresa tu usuario.",
            })}
          />
        </div>
        {errors.username && (
          <p className="text-xs text-red-600">{errors.username.message}</p>
        )}
      </div>

      {/* Campo de contraseña (sin trim: los espacios pueden ser parte de ella) */}
      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-700"
        >
          Contraseña
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={!!errors.password}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none aria-invalid:border-red-400"
            {...register("password", {
              required: "Ingresa tu contraseña.",
            })}
          />
        </div>
        {errors.password && (
          <p className="text-xs text-red-600">{errors.password.message}</p>
        )}
      </div>

      {/* Acciones del formulario */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleFillDemoCredentials}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <KeyRound className="h-3.5 w-3.5 text-slate-500" />
          <span>Rellenar demo</span>
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          Entrar
        </button>
      </div>
    </form>
  );
}
