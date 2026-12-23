import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Filter } from "lucide-react";

interface SpecialtyFilterProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  getLabel?: (value: string) => string;
}

export function SpecialtyFilter({
  value,
  options,
  onChange,
  getLabel,
}: SpecialtyFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const format = getLabel ?? ((v: string) => v);

  useEffect(() => {
    if (!isOpen) return;

    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const allOptions = ["", ...options];
  const isFiltered = value !== "";
  const displayValue = isFiltered ? format(value) : "Todas las especialidades";

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
        Especialidad
      </label>

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={[
          "group inline-flex items-center gap-2 rounded-xl border px-3 py-2",
          "text-sm font-medium shadow-sm cursor-pointer",
          "transition-all duration-200 ease-out",
          "focus:outline-none focus:ring-4 focus:ring-amber-500/15",
          isFiltered
            ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 hover:shadow dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60"
            : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:shadow dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:border-teal-700",
          isOpen
            ? "shadow ring-1 ring-amber-500/20 dark:ring-amber-400/30"
            : "",
        ].join(" ")}
      >
        <Filter
          className={`h-3.5 w-3.5 transition-colors duration-200 ${
            isFiltered
              ? "text-amber-600 dark:text-amber-400"
              : "text-slate-400 group-hover:text-slate-500 dark:text-slate-500 dark:group-hover:text-slate-400"
          }`}
        />
        <span className="flex-1 text-left">{displayValue}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-300 ease-out ${
            isFiltered
              ? "text-amber-600 dark:text-amber-400"
              : "text-slate-400 dark:text-slate-500"
          } ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <div
        role="listbox"
        aria-hidden={!isOpen}
        className={[
          "absolute left-0 top-full z-20 mt-1.5 w-full overflow-hidden",
          "rounded-xl border border-slate-200 bg-white py-1",
          "shadow-lg ring-1 ring-black/5",
          "dark:border-teal-800 dark:bg-teal-950 dark:ring-white/5",
          "origin-top transition-all duration-200 ease-out",
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "invisible -translate-y-1 scale-95 opacity-0 pointer-events-none",
        ].join(" ")}
      >
        {allOptions.map((opt, index) => {
          const isSelected = value === opt;
          return (
            <button
              key={opt || "__all__"}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => {
                onChange(opt);
                setIsOpen(false);
              }}
              style={{
                transitionDelay: isOpen ? `${index * 20}ms` : "0ms",
              }}
              className={[
                "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm",
                "transition-colors duration-150 cursor-pointer",
                isSelected
                  ? "bg-amber-50 font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                  : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-teal-900/60",
              ].join(" ")}
            >
              <span>{opt ? format(opt) : "Todas las especialidades"}</span>
              <Check
                className={`h-3.5 w-3.5 text-amber-600 dark:text-amber-400 transition-opacity duration-150 ${
                  isSelected ? "opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
