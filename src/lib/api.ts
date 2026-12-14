/**
 * Pemanggil API backend Buloo (PawCRM-Backend), khusus rute /api/platform.
 *
 * Sesi admin adalah cookie httpOnly `buloo_platform_session` yang dipasang oleh
 * backend, jadi setiap request wajib `credentials: "include"`. Frontend tidak
 * pernah melihat token-nya.
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  details: { field: string; message: string }[];
  constructor(message: string, status: number, details: { field: string; message: string }[] = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  const url = new URL(`${API_BASE}/platform${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Server tidak bisa dihubungi. Cek koneksi atau apakah backend sedang jalan.", 0);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const details = json?.details ?? json?.errors ?? [];
    let message: string = json?.message || `Gagal (${res.status})`;
    if (message === "Validation failed" && details.length) {
      message = details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join("; ");
    }
    if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/login")) {
      window.dispatchEvent(new Event("buloo-admin:unauthorized"));
    }
    throw new ApiError(message, res.status, details);
  }
  return json?.data as T;
}
