"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { api } from "@/lib/api";
import type { Admin } from "@/lib/types";

interface AuthState {
  admin: Admin | null;
  loading: boolean;
  setAdmin: (admin: Admin | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({ admin: null, loading: true, setAdmin: () => {}, logout: async () => {} });

/**
 * Siapa yang sedang masuk. GET /platform/auth/me adalah satu-satunya sumber
 * kebenaran (cookie sesi httpOnly ada di domain API, tidak terbaca di sini).
 * Respons 401 dari request mana pun mengirim kembali ke /login.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    api<{ admin: Admin }>("/auth/me")
      .then((data) => setAdmin(data.admin))
      .catch(() => setAdmin(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setAdmin(null);
      if (!window.location.pathname.startsWith("/login")) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    };
    window.addEventListener("buloo-admin:unauthorized", onUnauthorized);
    return () => window.removeEventListener("buloo-admin:unauthorized", onUnauthorized);
  }, [router]);

  useEffect(() => {
    if (loading) return;
    if (!admin && pathname !== "/login") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [admin, loading, pathname, router]);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setAdmin(null);
    router.replace("/login");
  }, [router]);

  return <AuthContext.Provider value={{ admin, loading, setAdmin, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
