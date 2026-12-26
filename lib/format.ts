const currencyFormatter = new Intl.NumberFormat("es-SV", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat("es-SV", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const numberFormatter = new Intl.NumberFormat("es-SV", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(value: string | number | null | undefined) {
  return currencyFormatter.format(toNumber(value));
}

export function formatCompactCurrency(value: string | number | null | undefined) {
  return compactCurrencyFormatter.format(toNumber(value));
}

export function formatQuantity(value: string | number | null | undefined) {
  return numberFormatter.format(toNumber(value));
}

/** Convierte un monto a string decimal con hasta `scale` decimales. */
export function toDecimalString(value: string | number, scale = 2): string {
  const numeric = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  if (!Number.isFinite(numeric)) return "0";
  return Number(numeric.toFixed(scale)).toString();
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  // Las fechas sin hora ("YYYY-MM-DD") se interpretan como fecha local para
  // evitar que se muestren un día antes por la zona horaria.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = new Date(dateOnly ? `${value}T12:00:00` : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value: string | null | undefined, fallback = "—") {
  const date = parseDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat("es-SV", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, fallback = "—") {
  const date = parseDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat("es-SV", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat("es-SV", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function relativeTime(value: string | null | undefined) {
  const date = parseDate(value);
  if (!date) return "—";
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.round(diffMs / 60_000);
  if (Math.abs(diffMinutes) < 1) return "hace un momento";
  if (Math.abs(diffMinutes) < 60) return `hace ${diffMinutes} min`;
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return `hace ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) return `hace ${diffDays} d`;
  return formatDate(value);
}
