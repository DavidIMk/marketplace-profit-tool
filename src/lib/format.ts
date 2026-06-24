const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return rupiahFormatter.format(Math.round(value));
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

export function formatMultiplier(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}x`;
}

/** Thousand-separated integer for editable currency inputs (empty when 0). */
export function formatThousands(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "";
  return numberFormatter.format(value);
}
