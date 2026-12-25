import { CreateUserForm } from "@/features/users/CreateUserForm";

export function UsersPage() {
  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            Administración
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            Gestión de Usuarios
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Crea nuevos usuarios para el sistema.
          </p>
        </header>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-teal-900 dark:bg-teal-950">
          <CreateUserForm />
        </div>
      </div>
    </section>
  );
}