const rupiahFormat = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const numberFormat = new Intl.NumberFormat("id-ID");

export const rupiah = (value: number | null | undefined) => (value == null ? "—" : rupiahFormat.format(value));
export const num = (value: number | null | undefined) => (value == null ? "—" : numberFormat.format(value));

export function bytes(value: number | null | undefined): string {
  if (value == null) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = value;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toLocaleString("id-ID", { maximumFractionDigits: v < 10 && i > 0 ? 1 : 0 })} ${units[i]}`;
}

export function date(value: string | Date | null | undefined, withTime = false): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Jakarta",
  });
}

export function duration(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d} hari ${h} jam`;
  if (h > 0) return `${h} jam ${m} menit`;
  return `${m} menit`;
}

/** yyyy-mm-dd untuk <input type="date">. */
export function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export const STATUS_LABELS: Record<string, string> = {
  trialing: "Masa coba",
  active: "Aktif",
  past_due: "Telat bayar",
  suspended: "Ditangguhkan",
  cancelled: "Berhenti",
};

export const STATUS_TONES: Record<string, Tone> = {
  trialing: "info",
  active: "success",
  past_due: "warning",
  suspended: "danger",
  cancelled: "neutral",
};

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";
