import { useCallback, useEffect, useState } from "react";
import { Search, Trash2, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { notifyAuditChanged } from "@/lib/auditService";
import { deleteUser, listUsers, ROLE_LABELS, type User } from "./usersService";
import { ActivityModal } from "./ActivityModal";
import { EditUserModal } from "./EditUserModal";
import { NewUserModal } from "./NewUserModal";

export function UsersCard() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [activityUser, setActivityUser] = useState<User | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    const target = deletingUser;
    setDeletingUser(null);
    setDeleteError(null);
    try {
      await deleteUser(target.username);
      notifyAuditChanged();
      void load();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "No se pudo eliminar el usuario.",
      );
    }
  };

  const shown = users.filter(
    (u) =>
      (!roleFilter || u.role === roleFilter) &&
      u.username.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const hasActiveFilters = query !== "" || roleFilter !== "";
  const roleOptions = [
    { value: "", label: "Todos los roles" },
    ...Object.entries(ROLE_LABELS).map(([value, label]) => ({
      value,
      label: String(label),
    })),
  ];
  const clearFilters = () => {
    setQuery("");
    setRoleFilter("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Usuarios
        </h2>
        <Button onClick={() => setIsOpen(true)}>Nuevo usuario</Button>
      </div>

      {deleteError && <Alert>{deleteError}</Alert>}

      <Card className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Input
              compact
              id="user-search"
              label="Buscar"
              icon={Search}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre de usuario…"
              aria-label="Buscar usuarios"
              trailing={
                query && (
                  <IconButton
                    onClick={() => setQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="h-3.5 w-3.5" />
                  </IconButton>
                )
              }
            />
          </div>

          <div className="w-52">
            <Select
              id="user-role"
              label="Rol"
              value={roleFilter}
              options={roleOptions}
              onChange={setRoleFilter}
            />
          </div>

          {hasActiveFilters && (
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" />
              <span>Limpiar filtros</span>
            </Button>
          )}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Mostrando{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {shown.length}
          </span>{" "}
          de {users.length}
        </p>
      </Card>

      {error ? (
        <Alert
          action={
            <Button variant="danger" size="sm" onClick={load}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      ) : (
        <Card className="overflow-x-auto">
          <table
            aria-label="Usuarios registrados"
            className="w-full border-collapse text-left text-sm"
          >
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-teal-900 dark:bg-teal-900/60 dark:text-slate-400">
                <th scope="col" className="px-4 py-3.5 font-semibold">
                  Usuario
                </th>
                <th scope="col" className="px-4 py-3.5 font-semibold">
                  Rol
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-right font-semibold"
                >
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-teal-900/50">
              {loading || shown.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                  >
                    {loading
                      ? "Cargando usuarios…"
                      : "No hay usuarios que mostrar."}
                  </td>
                </tr>
              ) : (
                shown.map((user) => (
                  <tr
                    key={user.username}
                    className="hover:bg-slate-50/70 dark:hover:bg-teal-900/40"
                  >
                    <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                      {user.username}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge className="bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {ROLE_LABELS[user.role] ?? user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setActivityUser(user)}
                        >
                          Ver actividad
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingUser(user)}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeletingUser(user)}
                          aria-label={`Eliminar ${user.username}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}

      {isOpen && (
        <NewUserModal
          onClose={() => setIsOpen(false)}
          onCreated={() => {
            setIsOpen(false);
            notifyAuditChanged();
            void load();
          }}
        />
      )}

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onUpdated={() => {
            setEditingUser(null);
            notifyAuditChanged();
            void load();
          }}
        />
      )}

      {deletingUser && (
        <ConfirmDialog
          isOpen
          title="Eliminar usuario"
          message={`¿Seguro que deseas eliminar a ${deletingUser.username}? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          cancelLabel="Cancelar"
          variant="danger"
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeletingUser(null)}
        />
      )}

      {activityUser && (
        <ActivityModal
          initialUsername={activityUser.username}
          onClose={() => setActivityUser(null)}
        />
      )}
    </div>
  );
}
