import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  hasError?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  highlighted?: boolean;
}

export function Select({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = "Seleccionar...",
  hasError = false,
  disabled = false,
  icon: Icon,
  highlighted = false,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    // Se captura antes que el modal para cerrar solo la lista y no todo el formulario
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen]);

  const selectedOption = options.find((option) => option.value === value);

  return (
    <div ref={containerRef} className="relative space-y-1">
      <label
        id={`${id}-label`}
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={[
          "group inline-flex w-full items-center gap-2 rounded-xl border px-3 py-2",
          "text-sm font-medium shadow-sm cursor-pointer",
          "transition-all duration-200 ease-out",
          "focus:outline-none focus:ring-4",
          "disabled:cursor-not-allowed disabled:opacity-60",
          hasError
            ? "border-red-400 bg-white text-slate-900 focus:ring-red-500/15 dark:border-red-600 dark:bg-red-950/20 dark:text-white"
            : highlighted
              ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 focus:ring-amber-500/15 dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60"
              : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:shadow focus:ring-amber-500/15 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:border-teal-700",
          isOpen
            ? "shadow ring-1 ring-amber-500/20 dark:ring-amber-400/30"
            : "",
        ].join(" ")}
      >
        {Icon && (
          <Icon
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 ${highlighted ? "text-amber-600 dark:text-amber-400" : "text-slate-400 dark:text-slate-500"}`}
          />
        )}
        <span
          className={`flex-1 truncate text-left ${
            selectedOption ? "" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ease-out dark:text-slate-500 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        role="listbox"
        aria-labelledby={`${id}-label`}
        aria-hidden={!isOpen}
        className={[
          "absolute left-0 top-full z-20 mt-1.5 max-h-60 w-full overflow-y-auto",
          "rounded-xl border border-slate-200 bg-white py-1",
          "shadow-lg ring-1 ring-black/5",
          "dark:border-teal-800 dark:bg-teal-950 dark:ring-white/5",
          "origin-top transition-all duration-200 ease-out",
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "invisible -translate-y-1 scale-95 opacity-0 pointer-events-none",
        ].join(" ")}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              style={{
                transitionDelay: isOpen
                  ? `${Math.min(index, 8) * 20}ms`
                  : "0ms",
              }}
              className={[
                "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm",
                "transition-colors duration-150 cursor-pointer",
                isSelected
                  ? "bg-amber-50 font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                  : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-teal-900/60",
              ].join(" ")}
            >
              <span>{option.label}</span>
              <Check
                className={`h-3.5 w-3.5 shrink-0 text-amber-600 transition-opacity duration-150 dark:text-amber-400 ${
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
