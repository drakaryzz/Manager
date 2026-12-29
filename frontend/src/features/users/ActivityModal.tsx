import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Clock,
  RefreshCw,
  Search,
  User as UserIcon,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  AUDIT_UPDATED_EVENT,
  displayActor,
  getAuditLog,
  sortAuditDesc,
  type ParsedAuditItem,
} from "@/lib/auditService";

const AUTO_REFRESH_MS = 15000;

type FilterMode = "all" | "user";

interface ActivityModalProps {
  onClose: () => void;
  initialUsername?: string | null;
}

function formatFullDate(value: string | null): string {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

function matchesQuery(item: ParsedAuditItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    displayActor(item),
    item.actor ?? "",
    item.summary,
    item.action,
    item.detail ?? "",
    item.timestamp ?? "",
    ...item.extra.map((e) => `${e.label} ${e.value}`),
    typeof item.raw === "string" ? item.raw : "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export function ActivityModal({
  onClose,
  initialUsername,
}: ActivityModalProps) {
  const [items, setItems] = useState<ParsedAuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(100);
  const [mode, setMode] = useState<FilterMode>(
    initialUsername ? "user" : "all",
  );
  const [query, setQuery] = useState("");

  const load = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      if (!silent) setError(null);

      try {
        const parsed = await getAuditLog(limit);
        setItems(parsed);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la actividad.",
          );
        }
      } finally {
        if (silent) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [limit],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    const refreshSilently = () => {
      if (document.visibilityState === "visible") {
        void load(true);
      }
    };

    const interval = window.setInterval(refreshSilently, AUTO_REFRESH_MS);
    window.addEventListener("focus", refreshSilently);
    document.addEventListener("visibilitychange", refreshSilently);
    window.addEventListener(AUDIT_UPDATED_EVENT, refreshSilently);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshSilently);
      document.removeEventListener("visibilitychange", refreshSilently);
      window.removeEventListener(AUDIT_UPDATED_EVENT, refreshSilently);
    };
  }, [load]);

  const ordered = useMemo(() => sortAuditDesc(items), [items]);

  const filtered = useMemo(() => {
    return ordered.filter((item) => {
      if (mode === "user" && initialUsername) {
        const needle = initialUsername.toLowerCase();
        const inFields =
          displayActor(item).toLowerCase().includes(needle) ||
          (item.actor?.toLowerCase().includes(needle) ?? false) ||
          item.summary.toLowerCase().includes(needle) ||
          item.action.toLowerCase().includes(needle) ||
          (item.detail?.toLowerCase().includes(needle) ?? false) ||
          item.extra.some((e) => e.value.toLowerCase().includes(needle));
        if (!inFields) return false;
      }
      return matchesQuery(item, query);
    });
  }, [ordered, mode, initialUsername, query]);

  return (
    <Modal
      isOpen
      onClose={onClose}
      labelledBy="activity-modal-title"
      className="max-w-3xl space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="activity-modal-title"
            className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white"
          >
            <Activity className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            Actividad detallada
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {initialUsername
              ? `Registros relacionados con ${initialUsername}`
              : "Últimos eventos de auditoría del sistema"}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void load(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              loading || refreshing ? "animate-spin" : ""
            }`}
          />
          <span>Actualizar</span>
        </Button>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        {initialUsername ? (
          <div className="w-72">
            <SegmentedControl<FilterMode>
              label="Filtrar actividad"
              value={mode}
              onChange={setMode}
              options={[
                { value: "user", label: `Solo ${initialUsername}` },
                { value: "all", label: "Todos" },
              ]}
            />
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-end gap-2">
          <div className="w-56">
            <Input
              compact
              id="activity-search"
              label="Buscar"
              icon={Search}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Acción, usuario, dato…"
              trailing={
                query ? (
                  <IconButton
                    aria-label="Limpiar búsqueda"
                    onClick={() => setQuery("")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    <span aria-hidden="true">×</span>
                  </IconButton>
                ) : undefined
              }
            />
          </div>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>Límite</span>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200"
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>500</option>
              <option value={1000}>1000</option>
            </select>
          </label>
        </div>
      </div>

      {error && (
        <Alert
          action={
            <Button variant="danger" size="sm" onClick={() => void load(false)}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Cargando actividad…
        </p>
      ) : filtered.length === 0 ? (
        <Alert tone="info">
          No hay registros que coincidan con los filtros actuales.
        </Alert>
      ) : (
        <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-teal-900 dark:bg-teal-900/30"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-teal-700 text-white dark:bg-teal-600">
                    <UserIcon className="mr-1 h-3 w-3" />
                    {displayActor(item)}
                  </Badge>
                  <span
                    className="font-semibold text-slate-900 dark:text-white"
                    title={item.action}
                  >
                    {item.summary}
                  </span>
                </div>

                <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock className="h-3 w-3" />
                  {formatFullDate(item.timestamp)}
                </span>
              </div>

              {item.detail && (
                <p className="mt-1.5 text-slate-700 dark:text-slate-200">
                  {item.detail}
                </p>
              )}

              {item.extra.length > 0 && (
                <dl className="mt-2 grid grid-cols-1 gap-1 rounded-lg border border-slate-200/80 bg-white/70 p-2 font-mono text-[11px] text-slate-600 sm:grid-cols-2 dark:border-teal-800 dark:bg-teal-950/50 dark:text-slate-300">
                  {item.extra.map((meta) => (
                    <div key={meta.label} className="flex gap-1 truncate">
                      <dt className="font-semibold text-slate-500 dark:text-slate-400">
                        {meta.label}:
                      </dt>
                      <dd className="truncate">{meta.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Mostrando{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {filtered.length}
          </span>{" "}
          de {items.length}
        </p>
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      </div>
    </Modal>
  );
}
