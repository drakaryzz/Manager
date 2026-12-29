import { useForm } from "react-hook-form";
import { Lock, User, Wrench } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import type { LoginCredentials } from "./authTypes.ts";

interface LoginFormProps {
  onLogin: (credentials: LoginCredentials) => Promise<unknown>;
}

// Formulario de inicio de sesión para el administrador del taller
export function LoginForm({ onLogin }: LoginFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    defaultValues: { username: "", password: "" },
  });

  const onValid = async (data: LoginCredentials) => {
    clearErrors("root");
    try {
      // onLogin hace POST /auth/login y lanza Error si el backend rechaza
      await onLogin(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "No se pudo iniciar sesión.";
      setError("root", { message });
    }
  };

  return (
    <Card className="w-full max-w-md p-7">
      <form onSubmit={handleSubmit(onValid)} noValidate className="space-y-5">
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

        {errors.root?.message && <Alert>{errors.root.message}</Alert>}

        <Input
          id="username"
          label="Usuario"
          icon={User}
          autoComplete="username"
          placeholder="Ej. admin"
          disabled={isSubmitting}
          error={errors.username?.message}
          {...register("username", {
            setValueAs: (value: string) => value.trim(),
            required: "Ingresa tu usuario.",
          })}
        />

        <PasswordInput
          id="password"
          label="Contraseña"
          icon={Lock}
          autoComplete="current-password"
          placeholder="••••••••"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register("password", { required: "Ingresa tu contraseña." })}
        />

        <div className="flex items-center justify-end pt-1">
          <Button
            type="submit"
            variant="submit"
            isLoading={isSubmitting}
            loadingText="Validando..."
            className="px-5"
          >
            Entrar
          </Button>
        </div>
      </form>
    </Card>
  );
}
