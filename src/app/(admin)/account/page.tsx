"use client";

import { useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth";
import { Alert, Button, Card, Field, Input, PageHeading } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api";
import { date } from "@/lib/format";

export default function AccountPage() {
  const { admin } = useAuth();
  const toast = useToast();
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirm) {
      setError("Ulangi kata sandi baru belum sama.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
      toast("Kata sandi diganti");
      setCurrent("");
      setNew("");
      setConfirm("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Akun saya" description={`${admin?.fullName} · ${admin?.email}`} />
      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <Card title="Ganti kata sandi">
          <form onSubmit={submit} className="grid gap-4">
            {error && <Alert>{error}</Alert>}
            <Field label="Kata sandi lama">
              <Input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required />
            </Field>
            <Field label="Kata sandi baru" hint="Minimal 8 karakter.">
              <Input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNew(e.target.value)} required />
            </Field>
            <Field label="Ulangi kata sandi baru">
              <Input type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" loading={busy}>
                Simpan kata sandi
              </Button>
            </div>
          </form>
        </Card>
        <Card title="Info">
          <p className="text-sm text-muted">Masuk terakhir: {admin?.lastLoginAt ? date(admin.lastLoginAt, true) : "—"}</p>
          <p className="mt-3 text-sm text-muted">
            Admin baru dibuat dari server dengan <code>npm run seed:platform-admin</code> di folder backend.
          </p>
        </Card>
      </div>
    </>
  );
}
