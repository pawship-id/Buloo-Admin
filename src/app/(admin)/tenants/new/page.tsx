"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy } from "lucide-react";

import { Alert, Button, Card, Field, Input, PageHeading, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, ApiError } from "@/lib/api";
import { rupiah, STATUS_LABELS } from "@/lib/format";
import type { Branch, Package, TenantDetail } from "@/lib/types";

interface CreateResult {
  tenant: TenantDetail;
  branch: Branch | null;
  credentials: { email: string; password: string; fullName: string };
}

/** Kata sandi acak 12 karakter, tanpa huruf yang mirip (0/O, 1/l). */
function randomPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(values, (v) => chars[v % chars.length]).join("");
}

export default function NewTenantPage() {
  const toast = useToast();
  const [packages, setPackages] = useState<Package[]>([]);
  const [form, setForm] = useState({
    name: "",
    legalName: "",
    taxId: "",
    timezone: "Asia/Jakarta",
    packageId: "",
    status: "trialing",
    ownerName: "",
    ownerEmail: "",
    ownerPassword: "",
    branchName: "",
    branchCode: "",
    branchCity: "",
    branchPhone: "",
    branchAddress: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CreateResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api<Package[]>("/packages").then((list) => setPackages(list.filter((p) => p.isActive))).catch(() => {});
  }, []);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const selected = packages.find((p) => p._id === form.packageId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setErrors({});
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name,
        timezone: form.timezone,
        status: form.status,
        firstAdmin: { fullName: form.ownerName, email: form.ownerEmail, password: form.ownerPassword },
      };
      if (form.legalName) body.legalName = form.legalName;
      if (form.taxId) body.taxId = form.taxId;
      if (form.packageId) body.packageId = form.packageId;
      if (form.branchName) {
        body.firstBranch = {
          name: form.branchName,
          ...(form.branchCode ? { code: form.branchCode } : {}),
          ...(form.branchCity ? { city: form.branchCity } : {}),
          ...(form.branchPhone ? { phone: form.branchPhone } : {}),
          ...(form.branchAddress ? { address: form.branchAddress } : {}),
        };
      }
      const created = await api<CreateResult>("/tenants", { method: "POST", body });
      setResult(created);
      toast(`Tenant ${created.tenant.name} dibuat`);
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field.replace(/^body\./, ""), d.message])));
      }
      setError(err instanceof Error ? err.message : "Gagal membuat tenant");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const text = `Akun Buloo untuk ${result.tenant.name}\nAlamat: https://app.buloo.id\nEmail: ${result.credentials.email}\nKata sandi: ${result.credentials.password}\n\nSilakan ganti kata sandi setelah masuk pertama kali.`;
    return (
      <>
        <PageHeading title="Tenant dibuat" description={result.tenant.name} />
        <div className="grid max-w-2xl gap-6">
          <Alert tone="warning">Kata sandi ini hanya tampil sekali. Salin dan kirim ke pemilik toko sekarang.</Alert>
          <Card title="Akun pemilik">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted">Nama</dt>
              <dd className="font-semibold">{result.credentials.fullName}</dd>
              <dt className="text-muted">Email</dt>
              <dd className="font-semibold">{result.credentials.email}</dd>
              <dt className="text-muted">Kata sandi</dt>
              <dd className="font-semibold tabular-nums">{result.credentials.password}</dd>
              <dt className="text-muted">Cabang pertama</dt>
              <dd>{result.branch?.name ?? "Belum dibuat"}</dd>
              <dt className="text-muted">Paket</dt>
              <dd>{result.tenant.package?.name ?? "Belum ada"}</dd>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                }}
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Tersalin" : "Salin pesan untuk pemilik"}
              </Button>
              <Link href={`/tenants/${result.tenant._id}`}>
                <Button>Buka detail tenant</Button>
              </Link>
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={submit}>
      <div className="sticky top-0 z-10 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div>
          <h1 className="text-2xl font-extrabold">Tenant baru</h1>
          <p className="text-sm text-muted">Peran, daftar akun, dan data hewan bawaan dibuat otomatis.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/tenants">
            <Button type="button" variant="secondary" size="lg">
              Batal
            </Button>
          </Link>
          <Button type="submit" size="lg" loading={busy}>
            Simpan tenant
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Identitas usaha">
          <div className="grid gap-4">
            <Field label="Nama usaha *" error={errors.name}>
              <Input value={form.name} onChange={set("name")} required maxLength={120} placeholder="mis. Pet Shop Ceria" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama badan usaha" hint="Dicetak di faktur. Kosongkan bila sama." error={errors.legalName}>
                <Input value={form.legalName} onChange={set("legalName")} maxLength={160} placeholder="PT / CV …" />
              </Field>
              <Field label="NPWP" error={errors.taxId}>
                <Input value={form.taxId} onChange={set("taxId")} maxLength={40} />
              </Field>
            </div>
            <Field label="Zona waktu">
              <Select value={form.timezone} onChange={set("timezone")}>
                <option value="Asia/Jakarta">WIB — Asia/Jakarta</option>
                <option value="Asia/Makassar">WITA — Asia/Makassar</option>
                <option value="Asia/Jayapura">WIT — Asia/Jayapura</option>
              </Select>
            </Field>
          </div>
        </Card>

        <Card title="Langganan">
          <div className="grid gap-4">
            <Field
              label="Paket"
              hint={
                selected
                  ? `${rupiah(selected.priceMonthly)}/bulan · ${selected.modules.length} modul · ${selected.maxBranches ?? "∞"} cabang · ${selected.maxUsers ?? "∞"} pengguna · coba ${selected.trialDays} hari`
                  : "Tanpa paket: semua modul aktif, tanpa batas cabang/pengguna."
              }
            >
              <Select value={form.packageId} onChange={set("packageId")}>
                <option value="">Belum pilih paket</option>
                {packages.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} — {rupiah(p.priceMonthly)}/bulan
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status awal">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        <Card title="Akun pemilik (Owner)">
          <div className="grid gap-4">
            <Field label="Nama *" error={errors["firstAdmin.fullName"]}>
              <Input value={form.ownerName} onChange={set("ownerName")} required maxLength={120} />
            </Field>
            <Field label="Email *" hint="Dipakai untuk masuk ke app.buloo.id." error={errors["firstAdmin.email"]}>
              <Input type="email" value={form.ownerEmail} onChange={set("ownerEmail")} required />
            </Field>
            <Field label="Kata sandi awal *" hint="Minimal 8 karakter. Pemilik bisa menggantinya setelah masuk." error={errors["firstAdmin.password"]}>
              <div className="flex gap-2">
                <Input value={form.ownerPassword} onChange={set("ownerPassword")} required minLength={8} className="tabular-nums" placeholder="Ketik atau tekan Acak" />
                <Button type="button" variant="secondary" className="h-10" onClick={() => setForm((f) => ({ ...f, ownerPassword: randomPassword() }))}>
                  Acak
                </Button>
              </div>
            </Field>
          </div>
        </Card>

        <Card title="Cabang pertama">
          <div className="grid gap-4">
            <Field label="Nama cabang" hint="Kosongkan bila cabang akan ditambah nanti." error={errors["firstBranch.name"]}>
              <Input value={form.branchName} onChange={set("branchName")} maxLength={120} placeholder="mis. Cabang Utama" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kode cabang" hint="Muncul di nomor dokumen." error={errors["firstBranch.code"]}>
                <Input value={form.branchCode} onChange={set("branchCode")} maxLength={8} placeholder="mis. CU" />
              </Field>
              <Field label="Kota" error={errors["firstBranch.city"]}>
                <Input value={form.branchCity} onChange={set("branchCity")} />
              </Field>
            </div>
            <Field label="Telepon" error={errors["firstBranch.phone"]}>
              <Input value={form.branchPhone} onChange={set("branchPhone")} />
            </Field>
            <Field label="Alamat" error={errors["firstBranch.address"]}>
              <Input value={form.branchAddress} onChange={set("branchAddress")} />
            </Field>
          </div>
        </Card>
      </div>
    </form>
  );
}
