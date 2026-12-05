import type { LoginCredentials } from "@/features/auth/authTypes.ts";
import { LoginForm } from "@/features/auth/LoginForm";

interface LoginPageProps {
  onLogin: (credentials: LoginCredentials) => void;
}

// Vista inicial de acceso: centra el formulario y bloquea el resto del sistema sin sesión
export function LoginPage({ onLogin }: LoginPageProps) {
  return (
    <main className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
      <LoginForm onLogin={onLogin} />
    </main>
  );
}
