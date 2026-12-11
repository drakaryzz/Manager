import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  User,
  Wrench,
} from "lucide-react";
import type { LoginCredentials } from "./authTypes.ts";
import { DEMO_ADMIN_CREDENTIALS } from "./authService.ts";

interface LoginFormProps {
  onLogin: (credentials: LoginCredentials) => void;
}

// Latencia simulada mientras no hay backend.
// Cuando exista la API: convertir `onLogin` a async y borrar este bloque.
const SIMULATED_LOGIN_DELAY_MS = 900;

// Formulario de inicio de sesión para el administrador del taller
export function LoginForm({ onLogin }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);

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

  const onValid = async (data: LoginCredentials) => {
    clearErrors("root");

    try {
      // Simula la ida y vuelta al backend
      await new Promise((resolve) =>
        window.setTimeout(resolve, SIMULATED_LOGIN_DELAY_MS),
      );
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
      className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40"
    >
      {/* Encabezado del formulario */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Iniciar sesión
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acceso exclusivo para el administrador del taller
          </p>
        </div>
      </div>

      {/* Error general del login */}
      {errors.root?.message && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 transition-colors duration-200 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {errors.root.message}
        </div>
      )}

      {/* Campo de usuario */}
      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Usuario
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Ej. admin"
            disabled={isSubmitting}
            aria-invalid={!!errors.username}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 aria-invalid:border-red-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-teal-800 dark:bg-teal-900/40 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/30 dark:aria-invalid:border-red-600"
            {...register("username", {
              setValueAs: (value: string) => value.trim(),
              required: "Ingresa tu usuario.",
            })}
          />
        </div>
        {errors.username && (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.username.message}
          </p>
        )}
      </div>

      {/* Campo de contraseña */}
      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Contraseña
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            disabled={isSubmitting}
            aria-invalid={!!errors.password}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 aria-invalid:border-red-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-teal-800 dark:bg-teal-900/40 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-amber-400 dark:focus:ring-amber-400/30 dark:aria-invalid:border-red-600"
            {...register("password", {
              required: "Ingresa tu contraseña.",
            })}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isSubmitting}
            aria-label={
              showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            aria-pressed={showPassword}
            aria-controls="password"
            title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-500 dark:hover:bg-teal-900/60 dark:hover:text-slate-300"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-red-600 dark:text-red-400">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Acciones del formulario */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleFillDemoCredentials}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 dark:border-teal-800 dark:text-slate-300 dark:hover:bg-teal-900"
        >
          <KeyRound className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          <span>Rellenar demo</span>
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Validando...</span>
            </>
          ) : (
            "Entrar"
          )}
        </button>
      </div>
    </form>
  );
}
