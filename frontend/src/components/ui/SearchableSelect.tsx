import { IconButton } from "@/components/ui/IconButton";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  options: SearchableOption[];
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  hasError?: boolean;
  onChange: (value: string) => void;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function SearchableSelect({
  id,
  label,
  value,
  options,
  placeholder = "Buscar y seleccionar…",
  emptyMessage = "Sin resultados.",
  disabled = false,
  hasError = false,
  onChange,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((opt) => opt.value === value) ?? null;

  const filteredOptions = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return options;
    return options.filter((opt) => {
      const text = normalizeText(
        `${opt.label} ${opt.sublabel ?? ""} ${opt.value}`,
      );
      return text.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) return;

    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-semibold text-slate-600 dark:text-slate-400"
      >
        {label}
      </label>

      <div className="relative">
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className={[
            "group inline-flex w-full items-center gap-2 rounded-xl border py-2 pl-3 pr-3 text-left text-sm font-medium shadow-sm",
            "transition-all duration-200 ease-out focus:outline-none focus:ring-4 focus:ring-amber-500/15",
            disabled
              ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-teal-900 dark:bg-teal-950/40 dark:text-slate-500"
              : hasError
                ? "cursor-pointer border-red-400 bg-white text-slate-700 dark:border-red-600 dark:bg-red-950/20 dark:text-slate-200"
                : selected
                  ? "cursor-pointer border-teal-600/40 bg-teal-50/60 text-slate-900 hover:bg-teal-50 dark:border-teal-700 dark:bg-teal-900/50 dark:text-white dark:hover:bg-teal-900/70"
                  : "cursor-pointer border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-teal-800 dark:bg-teal-900/40 dark:text-slate-300 dark:hover:border-teal-700",
          ].join(" ")}
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          <span
            className={`flex-1 truncate ${selected && !disabled ? "pr-7" : ""}`}
          >
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {selected && !disabled && (
          <IconButton
            aria-label="Limpiar selección"
            onClick={() => onChange("")}
            className="absolute right-9 top-1/2 -translate-y-1/2"
          >
            <X className="h-3.5 w-3.5" />
          </IconButton>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5 dark:border-teal-800 dark:bg-teal-950 dark:ring-white/5">
          <div className="border-b border-slate-100 p-2 dark:border-teal-900/60">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const first = filteredOptions[0];
                  if (!first) return;
                  onChange(first.value);
                  setIsOpen(false);
                }}
                placeholder="Buscar por nombre o ID…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {emptyMessage}
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={[
                      "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                      isSelected
                        ? "bg-teal-50 font-semibold text-teal-900 dark:bg-teal-900/60 dark:text-teal-100"
                        : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-teal-900/40",
                    ].join(" ")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block truncate text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
