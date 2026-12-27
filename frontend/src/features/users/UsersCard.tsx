import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { listUsers, ROLE_LABELS, type User } from "./usersService";
import { NewUserModal } from "./NewUserModal";

export function UsersCard() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await listUsers());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los usuarios.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const shown = users.filter((u) =>
    u.username.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Card className="space-y-4 p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Usuarios
        </h2>
        <Button onClick={() => setIsOpen(true)}>Nuevo usuario</Button>
      </div>
      <Input
        compact
        id="user-search"
        type="search"
        label="Buscar por nombre"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {loading ? (
        <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
          Cargando usuarios…
        </p>
      ) : error ? (
        <Alert
          action={
            <Button variant="danger" size="sm" onClick={load}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      ) : shown.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No hay usuarios que mostrar.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-teal-900/50">
          {shown.map((user) => (
            <li
              key={user.username}
              className="grid items-center justify-items-center gap-2 py-3 text-center text-sm sm:grid-cols-[1fr_1fr_2fr]"
            >
              <span className="font-medium">{user.username}</span>
              <span>{ROLE_LABELS[user.role] ?? user.role}</span>
              <span className="flex flex-wrap justify-center gap-2">
                {["Ver actividad", "Editar", "Desactivar"].map((action) => (
                  <Button
                    key={action}
                    variant="secondary"
                    size="sm"
                    aria-disabled
                    title="Aún no disponible"
                  >
                    {action}
                  </Button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {isOpen && (
        <NewUserModal
          onClose={() => setIsOpen(false)}
          onCreated={() => {
            setIsOpen(false);
            void load();
          }}
        />
      )}
    </Card>
  );
}
