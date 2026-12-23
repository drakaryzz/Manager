import type { LoginCredentials } from "@/features/auth/authTypes";
import { LoginForm } from "@/features/auth/LoginForm";

interface LoginPageProps {
  onLogin: (credentials: LoginCredentials) => Promise<unknown>;
}

// Vista inicial de acceso: centra el formulario y bloquea el resto del sistema sin sesión
export function LoginPage({ onLogin }: LoginPageProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-100 p-4 animate-fade-in transition-colors duration-300 dark:bg-slate-950">
      <LoginForm onLogin={onLogin} />
    </main>
  );
}
