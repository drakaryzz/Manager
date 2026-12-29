import { useId } from "react";
import { Filter } from "lucide-react";
import { Select } from "@/components/ui/Select";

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
  getLabel = (v) => v,
}: SpecialtyFilterProps) {
  return (
    <Select
      id={useId()}
      label="Especialidad"
      icon={Filter}
      highlighted={value !== ""}
      value={value}
      onChange={onChange}
      options={[
        { value: "", label: "Todas las especialidades" },
        ...options.map((v) => ({ value: v, label: getLabel(v) })),
      ]}
    />
  );
}
