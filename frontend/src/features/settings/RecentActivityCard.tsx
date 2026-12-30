import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ChevronRight,
  Clock,
  RefreshCw,
  User as UserIcon,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { ActivityModal } from "@/features/users/ActivityModal";
import {
  AUDIT_UPDATED_EVENT,
  displayActor,
  getAuditLog,
  getLatestAuditItems,
  type ParsedAuditItem,
} from "@/lib/auditService";

const AUTO_REFRESH_MS = 15000;

function formatShortDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function RecentActivityCard() {
  const [items, setItems] = useState<ParsedAuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    if (!silent) setError(null);

    try {
      const all = await getAuditLog(100);
      setItems(getLatestAuditItems(all, 5));
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar la actividad reciente.",
        );
      }
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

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

  return (
    <>
      <Card className="flex flex-col space-y-3 p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Activity className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Actividad reciente
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Últimos 5 eventos registrados en el sistema.
            </p>
          </div>

          <IconButton
            aria-label="Actualizar actividad reciente"
            onClick={() => void load(true)}
            disabled={loading || refreshing}
            title="Actualizar"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading || refreshing ? "animate-spin" : ""
              }`}
            />
          </IconButton>
        </div>

        {error ? (
          <Alert
            action={
              <Button
                variant="danger"
                size="sm"
                onClick={() => void load(false)}
              >
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        ) : loading ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Cargando actividad…
          </p>
        ) : items.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Sin actividad reciente.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-teal-900/50">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Badge className="shrink-0 bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <UserIcon className="mr-1 h-3 w-3" />
                    {displayActor(item)}
                  </Badge>
                  <span
                    className="truncate text-xs font-medium text-slate-800 dark:text-slate-100"
                    title={item.action}
                  >
                    {item.summary}
                  </span>
                </div>

                {item.timestamp && (
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                    <Clock className="h-3 w-3" />
                    {formatShortDate(item.timestamp)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex justify-end border-t border-slate-100 pt-3 dark:border-teal-900/50">
          <Button variant="secondary" size="sm" onClick={() => setIsOpen(true)}>
            <span>Ver más</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </Card>

      {isOpen && <ActivityModal onClose={() => setIsOpen(false)} />}
    </>
  );
}
