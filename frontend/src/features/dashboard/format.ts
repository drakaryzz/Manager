// $4,862.50 (igual que la tabla de equipos, con separador de miles)
export function formatMoney(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// 11,5 (coma decimal, máximo 1 decimal)
export function formatNumber(value: number): string {
  return value.toLocaleString("es", { maximumFractionDigits: 1 });
}

export function formatHours(value: number): string {
  return `${formatNumber(value)} h`;
}
