"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Alert, Badge, Button, Card, Field, Input, Modal, PageHeading, Spinner, Switch, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api";
import { num, rupiah } from "@/lib/format";
import type { ModuleOption, Package } from "@/lib/types";

interface FormState {
  code: string;
  name: string;
  description: string;
  priceMonthly: string;
  priceYearly: string;
  trialDays: string;
  maxBranches: string;
  maxUsers: string;
  isActive: boolean;
  sortOrder: string;
  modules: Set<string>;
  applyToTenants: boolean;
}

const toNumberOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

export default function PackagesPage() {
  const toast = useToast();
  const [packages, setPackages] = useState<Package[] | null>(null);
  const [modules, setModules] = useState<ModuleOption[]>([]);
  const [editing, setEditing] = useState<Package | "new" | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<Package | null>(null);

  const load = useCallback(() => {
    api<Package[]>("/packages").then(setPackages).catch((e) => toast(e.message, "error"));
  }, [toast]);

  useEffect(() => {
    load();
    api<ModuleOption[]>("/modules").then(setModules).catch(() => {});
  }, [load]);

  const label = (key: string) => modules.find((m) => m.key === key)?.label ?? key;

  function open(pkg: Package | "new") {
    setFormError("");
    setEditing(pkg);
    setForm(
      pkg === "new"
        ? {
            code: "",
            name: "",
            description: "",
            priceMonthly: "0",
            priceYearly: "",
            trialDays: "14",
            maxBranches: "",
            maxUsers: "",
            isActive: true,
            sortOrder: String(packages?.length ?? 0),
            modules: new Set(modules.map((m) => m.key)),
            applyToTenants: false,
          }
        : {
            code: pkg.code,
            name: pkg.name,
            description: pkg.description ?? "",
            priceMonthly: String(pkg.priceMonthly ?? 0),
            priceYearly: pkg.priceYearly == null ? "" : String(pkg.priceYearly),
            trialDays: String(pkg.trialDays ?? 0),
            maxBranches: pkg.maxBranches == null ? "" : String(pkg.maxBranches),
            maxUsers: pkg.maxUsers == null ? "" : String(pkg.maxUsers),
            isActive: pkg.isActive,
            sortOrder: String(pkg.sortOrder ?? 0),
            modules: new Set(pkg.modules),
            applyToTenants: false,
          },
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setFormError("");
    const body = {
      code: form.code,
      name: form.name,
      description: form.description,
      priceMonthly: Number(form.priceMonthly || 0),
      priceYearly: toNumberOrNull(form.priceYearly),
      trialDays: Number(form.trialDays || 0),
      maxBranches: toNumberOrNull(form.maxBranches),
      maxUsers: toNumberOrNull(form.maxUsers),
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder || 0),
      modules: [...form.modules],
    };
    try {
      if (editing === "new") {
        await api("/packages", { method: "POST", body });
        toast(`Paket ${form.name} dibuat`);
      } else if (editing) {
        const updated = await api<Package & { tenantsUpdated: number }>(`/packages/${editing._id}`, {
          method: "PATCH",
          body: { ...body, applyToTenants: form.applyToTenants },
        });
        toast(form.applyToTenants ? `Paket disimpan. Modul ${updated.tenantsUpdated} tenant ikut diperbarui.` : "Paket disimpan");
      }
      setEditing(null);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await api(`/packages/${deleting._id}`, { method: "DELETE" });
      toast("Paket dihapus");
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
    setDeleting(null);
  }

  return (
    <>
      <PageHeading
        title="Paket langganan"
        description="Isi modul dan batas cabang/pengguna tiap paket. Memilih paket di tenant otomatis mengatur modulnya."
        actions={
          <Button onClick={() => open("new")}>
            <Plus className="size-4" /> Paket baru
          </Button>
        }
      />

      {!packages ? (
        <Spinner />
      ) : packages.length === 0 ? (
        <Card>
          <p className="text-[15px]">Belum ada paket.</p>
          <button type="button" onClick={() => open("new")} className="mt-1 cursor-pointer text-sm font-semibold text-primary hover:underline">
            Buat yang pertama →
          </button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => (
            <section key={p._id} className="flex flex-col rounded-xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">{p.name}</h3>
                  <p className="text-xs text-muted">{p.code}</p>
                </div>
                {p.isActive ? <Badge tone="success">Aktif</Badge> : <Badge>Nonaktif</Badge>}
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums">
                {rupiah(p.priceMonthly)}
                <span className="text-sm font-normal text-muted"> /bulan</span>
              </p>
              {p.priceYearly != null && <p className="text-sm text-muted tabular-nums">{rupiah(p.priceYearly)} /tahun</p>}
              {p.description && <p className="mt-2 text-sm text-muted">{p.description}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Cabang</dt>
                  <dd className="font-semibold tabular-nums">{p.maxBranches ?? "Tanpa batas"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Pengguna</dt>
                  <dd className="font-semibold tabular-nums">{p.maxUsers ?? "Tanpa batas"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Masa coba</dt>
                  <dd className="font-semibold tabular-nums">{p.trialDays ? `${p.trialDays} hari` : "Tidak ada"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Dipakai</dt>
                  <dd className="font-semibold tabular-nums">{num(p.tenantCount ?? 0)} tenant</dd>
                </div>
              </dl>
              <div className="mt-4">
                <p className="mb-1.5 text-xs text-muted">
                  Modul ({p.modules.length} dari {modules.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {p.modules.length === 0 ? <span className="text-sm text-muted">Hanya modul wajib</span> : p.modules.map((m) => <Badge key={m} tone="info">{label(m)}</Badge>)}
                </div>
              </div>
              <div className="mt-auto flex justify-end gap-1 pt-4">
                <Button variant="ghost" size="sm" onClick={() => setDeleting(p)}>
                  <Trash2 className="size-4" /> Hapus
                </Button>
                <Button variant="secondary" size="sm" onClick={() => open(p)}>
                  <Pencil className="size-4" /> Ubah
                </Button>
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null && form !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Paket baru" : "Ubah paket"}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit" form="package-form" loading={busy}>
              Simpan paket
            </Button>
          </>
        }
      >
        {form && (
          <form id="package-form" onSubmit={save} className="grid gap-4">
            {formError && <Alert>{formError}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama paket *">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} autoFocus placeholder="mis. Starter" />
              </Field>
              <Field label="Kode *" hint="Huruf, angka, tanda hubung.">
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.replace(/[^A-Za-z0-9-]/g, "") })}
                  required
                  maxLength={40}
                  placeholder="mis. STARTER"
                />
              </Field>
            </div>
            <Field label="Deskripsi">
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Harga per bulan (Rp)">
                <Input type="number" min={0} step={1000} value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })} className="tabular-nums" />
              </Field>
              <Field label="Harga per tahun (Rp)" hint="Kosongkan bila tidak ada.">
                <Input type="number" min={0} step={1000} value={form.priceYearly} onChange={(e) => setForm({ ...form, priceYearly: e.target.value })} className="tabular-nums" />
              </Field>
              <Field label="Masa coba (hari)">
                <Input type="number" min={0} max={365} value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: e.target.value })} className="tabular-nums" />
              </Field>
              <Field label="Maks. cabang" hint="Kosong = tanpa batas.">
                <Input type="number" min={1} value={form.maxBranches} onChange={(e) => setForm({ ...form, maxBranches: e.target.value })} className="tabular-nums" />
              </Field>
              <Field label="Maks. pengguna" hint="Kosong = tanpa batas.">
                <Input type="number" min={1} value={form.maxUsers} onChange={(e) => setForm({ ...form, maxUsers: e.target.value })} className="tabular-nums" />
              </Field>
              <Field label="Urutan tampil">
                <Input type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} className="tabular-nums" />
              </Field>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">Modul dalam paket</span>
                <span className="flex gap-3 text-sm">
                  <button type="button" className="cursor-pointer font-semibold text-primary hover:underline" onClick={() => setForm({ ...form, modules: new Set(modules.map((m) => m.key)) })}>
                    Pilih semua
                  </button>
                  <button type="button" className="cursor-pointer font-semibold text-primary hover:underline" onClick={() => setForm({ ...form, modules: new Set() })}>
                    Kosongkan
                  </button>
                </span>
              </div>
              <p className="mb-2 text-xs text-muted">Beranda, Pelanggan, dan Pengaturan selalu aktif di semua paket.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {modules.map((m) => (
                  <label key={m.key} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={form.modules.has(m.key)}
                      onChange={(e) => {
                        const next = new Set(form.modules);
                        if (e.target.checked) next.add(m.key);
                        else next.delete(m.key);
                        setForm({ ...form, modules: next });
                      }}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm">
              <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Paket aktif" />
              Paket aktif (bisa dipilih untuk tenant baru)
            </div>

            {editing !== "new" && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-tint-warning p-4 text-sm">
                <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={form.applyToTenants} onChange={(e) => setForm({ ...form, applyToTenants: e.target.checked })} />
                <span>
                  <strong>Terapkan modul ke semua tenant paket ini.</strong> Modul yang diatur manual per tenant akan ditimpa. Bila tidak dicentang, hanya tenant baru yang ikut.
                </span>
              </label>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Hapus paket?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={remove}>
              Hapus paket
            </Button>
          </>
        }
      >
        <p className="text-[15px]">
          Paket <strong>{deleting?.name}</strong> tidak bisa dipilih lagi. Paket yang masih dipakai tenant tidak bisa dihapus.
        </p>
      </Modal>
    </>
  );
}
