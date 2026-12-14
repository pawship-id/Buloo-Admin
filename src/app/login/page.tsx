"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import type { Admin } from "@/lib/types";

function LoginForm() {
  const { admin, setAdmin } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (admin) router.replace(next.startsWith("/") ? next : "/");
  }, [admin, next, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<{ admin: Admin }>("/auth/login", { method: "POST", body: { email, password } });
      setAdmin(data.admin);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal masuk");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Masuk</h1>
        <p className="mt-1 text-sm text-muted">Khusus tim Buloo.</p>
      </div>
      <div className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Email">
          <Input type="email" autoComplete="username" placeholder="nama@buloo.id" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Field>
        <Field label="Kata sandi">
          <Input type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button type="submit" loading={busy} className="mt-1 w-full">
          Masuk
        </Button>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2">
          <Image src="/brand/buloo-logo.svg" alt="Buloo" width={164} height={48} priority className="h-12 w-auto" />
          <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold text-primary">Admin</span>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-muted">© Buloo — khusus tim internal.</p>
      </div>
    </main>
  );
}
