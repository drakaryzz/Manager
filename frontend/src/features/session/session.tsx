import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

const LIMIT_KEY = "workshop_idle_minutes";
const ACTIVITY_KEY = "workshop_last_activity"; // compartido entre pestañas
const OPTIONS = [
  { value: "15", label: "15 min" },
  { value: "30", label: "30 min" },
  { value: "60", label: "1 hora" },
  { value: "480", label: "8 horas" },
] as const;
type Minutes = (typeof OPTIONS)[number]["value"];

function readLimit(): Minutes {
  const saved = localStorage.getItem(LIMIT_KEY);
  return OPTIONS.find((o) => o.value === saved)?.value ?? "30";
}

const touch = () => localStorage.setItem(ACTIVITY_KEY, String(Date.now()));

export function SessionCard() {
  const [minutes, setMinutes] = useState<Minutes>(readLimit);
  return (
    <Card className="space-y-3 p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
        Sesión
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Cerrar sesión por inactividad. Se guarda en este navegador.
      </p>
      <SegmentedControl
        label="Tiempo de inactividad"
        value={minutes}
        options={OPTIONS}
        onChange={(value) => {
          setMinutes(value);
          localStorage.setItem(LIMIT_KEY, value);
        }}
      />
    </Card>
  );
}

export function SessionGuard({ onLogout }: { onLogout: () => void }) {
  const [warning, setWarning] = useState(false);

  const stay = useCallback(() => {
    touch();
    setWarning(false);
  }, []);

  useEffect(() => {
    touch();
    let warned = false;
    const check = () => {
      const idle = Date.now() - Number(localStorage.getItem(ACTIVITY_KEY));
      const limit = Number(readLimit()) * 60_000;
      if (idle >= limit) return onLogout();
      warned = idle >= limit - 60_000;
      setWarning(warned);
    };
    // Con el aviso abierto, hay que confirmar con el botón
    const onActivity = () => {
      check();
      if (!warned) touch();
    };
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    events.forEach((name) => window.addEventListener(name, onActivity, true));
    const timer = window.setInterval(check, 1000);
    return () => {
      events.forEach((name) =>
        window.removeEventListener(name, onActivity, true),
      );
      window.clearInterval(timer);
    };
  }, [onLogout]);

  return (
    <Modal
      isOpen={warning}
      onClose={stay}
      role="alertdialog"
      labelledBy="idle-title"
      className="max-w-md space-y-4"
    >
      <h2
        id="idle-title"
        className="text-lg font-bold text-slate-900 dark:text-white"
      >
        Tu sesión está por cerrarse
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Se cerrará en menos de 1 minuto por inactividad.
      </p>
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onLogout}>
          Cerrar sesión
        </Button>
        <Button variant="submit" onClick={stay}>
          Seguir conectado
        </Button>
      </div>
    </Modal>
  );
}
