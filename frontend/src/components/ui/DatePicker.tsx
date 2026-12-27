import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface DatePickerProps {
  id: string;
  label: string;
  value: string; // AAAA-MM-DD o ""
  onChange: (value: string) => void;
  min?: string;
  error?: string;
}

const WEEK = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function toISO(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

// Se construye con hora local para no correr un día por la zona horaria
function fromISO(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addMonths(date: Date, amount: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(date.getDate(), last));
  return first;
}

function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

const NAV =
  "cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:text-slate-400 dark:hover:bg-teal-900/60";

export function DatePicker({
  id,
  label,
  value,
  onChange,
  min,
  error,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(() => new Date());
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);

  const today = toISO(new Date());
  const isDisabled = (iso: string) => Boolean(min && iso < min);

  const open = () => {
    let start = value || today;
    if (min && start < min) start = min;
    setActive(fromISO(start));
    shouldFocus.current = true;
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    popupRef.current?.scrollIntoView({ block: "nearest" });

    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node))
        setIsOpen(false);
    };
    // En captura: Escape cierra solo el calendario y no el formulario
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !shouldFocus.current) return;
    shouldFocus.current = false;
    popupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${toISO(active)}"]`)
      ?.focus();
  }, [isOpen, active]);

  const select = (iso: string) => {
    onChange(iso);
    close();
  };

  const onGridKeyDown = (event: ReactKeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const next = addDays(active, step);
    if (isDisabled(toISO(next))) return;
    shouldFocus.current = true;
    setActive(next);
  };

  const year = active.getFullYear();
  const month = active.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // semana desde lunes
  const days = new Date(year, month + 1, 0).getDate();
  const title = new Intl.DateTimeFormat("es", {
    month: "long",
    year: "numeric",
  }).format(active);

  return (
    <div
      ref={containerRef}
      className="relative space-y-1"
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && !event.currentTarget.contains(next)) setIsOpen(false);
      }}
    >
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => (isOpen ? close() : open())}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 dark:bg-teal-900/40 ${
          error
            ? "border-red-400 focus:ring-red-500/30 dark:border-red-600"
            : "border-slate-300 focus:ring-amber-500/30 dark:border-teal-800"
        }`}
      >
        <span
          className={
            value
              ? "text-slate-900 dark:text-white"
              : "text-slate-400 dark:text-slate-500"
          }
        >
          {value
            ? new Intl.DateTimeFormat("es", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }).format(fromISO(value))
            : "Seleccionar fecha"}
        </span>
        <Calendar
          aria-hidden="true"
          className="h-4 w-4 text-amber-600 dark:text-amber-400"
        />
      </button>

      {isOpen && (
        <div
          ref={popupRef}
          role="dialog"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-teal-800 dark:bg-teal-950"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              className={NAV}
              aria-label="Mes anterior"
              onClick={() => setActive(addMonths(active, -1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span
              aria-live="polite"
              className="text-sm font-semibold capitalize text-slate-900 dark:text-white"
            >
              {title}
            </span>
            <button
              type="button"
              className={NAV}
              aria-label="Mes siguiente"
              onClick={() => setActive(addMonths(active, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div
            className="grid grid-cols-7 gap-1 text-center"
            onKeyDown={onGridKeyDown}
          >
            {WEEK.map((day) => (
              <span
                key={day}
                className="py-1 text-xs font-medium text-slate-400 dark:text-slate-500"
              >
                {day}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const iso = toISO(new Date(year, month, i + 1));
              const selected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  data-date={iso}
                  disabled={isDisabled(iso)}
                  tabIndex={i + 1 === active.getDate() ? 0 : -1}
                  aria-pressed={selected}
                  aria-current={iso === today ? "date" : undefined}
                  onClick={() => select(iso)}
                  className={`h-8 cursor-pointer rounded-lg text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:cursor-not-allowed disabled:opacity-30 ${
                    selected
                      ? "bg-amber-500 font-semibold text-slate-950"
                      : `text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-teal-900 ${
                          iso === today
                            ? "font-bold ring-1 ring-amber-500/60"
                            : ""
                        }`
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p
          id={`${id}-error`}
          className="text-xs text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
