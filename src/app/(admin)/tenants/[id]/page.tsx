"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";

import { Alert, Badge, Button, Card, Field, Input, Modal, Select, Spinner, Switch, Table, Td, Th, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api";
import { date, num, rupiah, STATUS_LABELS, STATUS_TONES, toDateInput } from "@/lib/format";
import type { Branch, ModuleOption, Package, Paginated, TenantDetail } from "@/lib/types";

const TABS = [
  { key: "subscription", label: "Langganan" },
  { key: "branches", label: "Cabang" },
  { key: "modules", label: "Modul" },
  { key: "profile", label: "Identitas & pemilik" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [tenant, setTenant] = useState<TenantDetail | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<TabKey>("subscription");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(() => {
    api<TenantDetail>(`/tenants/${id}`).then(setTenant).catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  if (error) return <Alert>{error}</Alert>;
  if (!tenant) return <Spinner />;

  async function remove() {
    try {
      setTenant(await api<TenantDetail>(`/tenants/${id}`, { method: "DELETE" }));
      toast("Tenant dihapus. Data tetap tersimpan dan bisa dipulihkan.");
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setConfirmDelete(false);
  }

  async function restore() {
    try {
      setTenant(await api<TenantDetail>(`/tenants/${id}/restore`, { method: "PATCH" }));
      toast("Tenant dipulihkan");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <>
      <Link href="/tenants" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" /> Semua tenant
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold">{tenant.name}</h1>
            <Badge tone={STATUS_TONES[tenant.subscription.status]}>{STATUS_LABELS[tenant.subscription.status]}</Badge>
            {tenant.deletedAt && <Badge tone="danger">Dihapus</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted tabular-nums">
            {tenant.code} · {tenant.slug} · dibuat {date(tenant.createdAt)} · {num(tenant.branchCount)} cabang · {num(tenant.userCount)} pengguna
          </p>
        </div>
        {tenant.deletedAt ? (
          <Button variant="secondary" onClick={restore}>
            <RotateCcw className="size-4" /> Pulihkan tenant
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-4" /> Hapus tenant
          </Button>
        )}
      </div>

      {tenant.deletedAt && (
        <div className="mb-6">
          <Alert>Tenant ini sudah dihapus pada {date(tenant.deletedAt, true)}. Pulihkan dulu untuk mengubahnya.</Alert>
        </div>
      )}

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px h-11 cursor-pointer border-b-2 px-4 text-sm font-semibold whitespace-nowrap transition",
              tab === t.key ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <fieldset disabled={Boolean(tenant.deletedAt)} className="min-w-0">
        {tab === "subscription" && <SubscriptionTab tenant={tenant} onSaved={setTenant} />}
        {tab === "branches" && <BranchesTab tenant={tenant} onChanged={load} />}
        {tab === "modules" && <ModulesTab tenant={tenant} onSaved={setTenant} />}
        {tab === "profile" && <ProfileTab tenant={tenant} onSaved={setTenant} />}
      </fieldset>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus tenant?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={remove}>
              Hapus tenant
            </Button>
          </>
        }
      >
        <p className="text-[15px]">
          <strong>{tenant.name}</strong> tidak bisa dipakai lagi oleh stafnya. Datanya tidak dihapus dari database dan tenant bisa dipulihkan kapan saja.
        </p>
      </Modal>
    </>
  );
}

/* ── Langganan ──────────────────────────────────────────────────────────── */

function SubscriptionTab({ tenant, onSaved }: { tenant: TenantDetail; onSaved: (t: TenantDetail) => void }) {
  const toast = useToast();
  const [packages, setPackages] = useState<Package[]>([]);
  const [packageId, setPackageId] = useState(tenant.subscription.packageId ?? "");
  const [status, setStatus] = useState(tenant.subscription.status);
  const [trialEndsAt, setTrialEndsAt] = useState(toDateInput(tenant.subscription.trialEndsAt));
  const [keepModules, setKeepModules] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Package[]>("/packages").then(setPackages).catch(() => {});
  }, []);

  const packageChanged = (tenant.subscription.packageId ?? "") !== packageId;
  const selected = packages.find((p) => p._id === packageId);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = await api<TenantDetail>(`/tenants/${tenant._id}/subscription`, {
        method: "PATCH",
        body: { packageId: packageId || null, status, trialEndsAt: trialEndsAt ? new Date(`${trialEndsAt}T23:59:59+07:00`).toISOString() : null, keepModules },
      });
      onSaved(updated);
      toast("Langganan disimpan");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-3">
      <Card title="Langganan" className="lg:col-span-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Paket" className="sm:col-span-2">
            <Select value={packageId} onChange={(e) => setPackageId(e.target.value)}>
              <option value="">Tanpa paket (semua modul, tanpa batas)</option>
              {packages.map((p) => (
                <option key={p._id} value={p._id} disabled={!p.isActive && p._id !== tenant.subscription.packageId}>
                  {p.name} — {rupiah(p.priceMonthly)}/bulan{!p.isActive ? " (nonaktif)" : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Masa coba sampai" hint="Kosongkan bila tidak ada masa coba.">
            <Input type="date" value={trialEndsAt} onChange={(e) => setTrialEndsAt(e.target.value)} />
          </Field>
          {packageChanged && selected && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-tint-warning p-4 text-sm sm:col-span-2">
              <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={keepModules} onChange={(e) => setKeepModules(e.target.checked)} />
              <span>
                <strong>Pertahankan modul yang sekarang.</strong> Bila tidak dicentang, modul tenant diganti mengikuti paket {selected.name} ({selected.modules.length} modul).
              </span>
            </label>
          )}
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" loading={busy}>
            Simpan langganan
          </Button>
        </div>
      </Card>

      <Card title="Paket saat ini">
        {tenant.package ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">Nama</dt>
            <dd className="font-semibold">{tenant.package.name}</dd>
            <dt className="text-muted">Harga</dt>
            <dd className="tabular-nums">{rupiah(tenant.package.priceMonthly)}/bulan</dd>
            <dt className="text-muted">Cabang</dt>
            <dd className="tabular-nums">
              {num(tenant.branchCount)} / {tenant.package.maxBranches ?? "∞"}
            </dd>
            <dt className="text-muted">Pengguna</dt>
            <dd className="tabular-nums">
              {num(tenant.userCount)} / {tenant.package.maxUsers ?? "∞"}
            </dd>
            <dt className="text-muted">Masa coba</dt>
            <dd className="tabular-nums">{tenant.subscription.trialEndsAt ? `s/d ${date(tenant.subscription.trialEndsAt)}` : "—"}</dd>
          </dl>
        ) : (
          <p className="text-sm text-muted">Belum ada paket. Semua modul aktif dan tanpa batas cabang/pengguna.</p>
        )}
      </Card>
    </form>
  );
}

/* ── Cabang ─────────────────────────────────────────────────────────────── */

const EMPTY_BRANCH = { name: "", code: "", city: "", phone: "", address: "", isActive: true };

function BranchesTab({ tenant, onChanged }: { tenant: TenantDetail; onChanged: () => void }) {
  const toast = useToast();
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const [form, setForm] = useState(EMPTY_BRANCH);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(() => {
    api<Paginated<Branch>>(`/tenants/${tenant._id}/branches`, { query: { includeDeleted: true } })
      .then((d) => setBranches(d.items))
      .catch((e) => toast(e.message, "error"));
  }, [tenant._id, toast]);

  useEffect(load, [load]);

  function open(branch: Branch | "new") {
    setFormError("");
    setEditing(branch);
    setForm(
      branch === "new"
        ? EMPTY_BRANCH
        : { name: branch.name, code: branch.code ?? "", city: branch.city ?? "", phone: branch.phone ?? "", address: branch.address ?? "", isActive: branch.isActive },
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const body = { name: form.name, code: form.code || null, city: form.city || null, phone: form.phone || null, address: form.address || null, isActive: form.isActive };
      if (editing === "new") {
        await api(`/tenants/${tenant._id}/branches`, { method: "POST", body: { ...body, code: form.code || undefined, city: form.city || undefined, phone: form.phone || undefined, address: form.address || undefined } });
        toast("Cabang ditambahkan. Gudang bawaannya juga sudah dibuat.");
      } else if (editing) {
        await api(`/tenants/${tenant._id}/branches/${editing._id}`, { method: "PATCH", body });
        toast("Cabang disimpan");
      }
      setEditing(null);
      load();
      onChanged();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleDeleted(branch: Branch) {
    try {
      if (branch.deletedAt) {
        await api(`/tenants/${tenant._id}/branches/${branch._id}/restore`, { method: "PATCH" });
        toast("Cabang dipulihkan");
      } else {
        await api(`/tenants/${tenant._id}/branches/${branch._id}`, { method: "DELETE" });
        toast("Cabang dihapus");
      }
      load();
      onChanged();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  const limit = tenant.package?.maxBranches;
  const live = branches?.filter((b) => !b.deletedAt).length ?? 0;

  return (
    <Card
      title="Cabang"
      actions={
        <>
          {limit && (
            <span className="text-sm text-muted tabular-nums">
              {live} dari {limit} cabang paket
            </span>
          )}
          <Button onClick={() => open("new")} disabled={Boolean(limit && live >= limit)}>
            <Plus className="size-4" /> Tambah cabang
          </Button>
        </>
      }
    >
      {!branches ? (
        <Spinner />
      ) : (
        <Table
          head={
            <>
              <Th>Cabang</Th>
              <Th>Kode</Th>
              <Th>Kota</Th>
              <Th>Telepon</Th>
              <Th>Status</Th>
              <Th />
            </>
          }
          empty={branches.length === 0 && <p className="p-6 text-center text-sm text-muted">Belum ada cabang. Tambah yang pertama →</p>}
        >
          {branches.map((b) => (
            <tr key={b._id} className={cn(b.deletedAt && "text-muted")}>
              <Td>
                <span className={cn("font-semibold", b.deletedAt && "line-through")}>{b.name}</span>
                {b.address && <p className="text-xs text-muted">{b.address}</p>}
              </Td>
              <Td className="tabular-nums">{b.code ?? "—"}</Td>
              <Td>{b.city ?? "—"}</Td>
              <Td className="tabular-nums">{b.phone ?? "—"}</Td>
              <Td>{b.deletedAt ? <Badge tone="danger">Dihapus</Badge> : b.isActive ? <Badge tone="success">Aktif</Badge> : <Badge>Nonaktif</Badge>}</Td>
              <Td right>
                <div className="flex justify-end gap-1">
                  {!b.deletedAt && (
                    <Button variant="ghost" size="sm" onClick={() => open(b)} aria-label={`Ubah ${b.name}`}>
                      <Pencil className="size-4" /> Ubah
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => toggleDeleted(b)}>
                    {b.deletedAt ? <RotateCcw className="size-4" /> : <Trash2 className="size-4" />} {b.deletedAt ? "Pulihkan" : "Hapus"}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Tambah cabang" : "Ubah cabang"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit" form="branch-form" loading={busy}>
              Simpan cabang
            </Button>
          </>
        }
      >
        <form id="branch-form" onSubmit={save} className="grid gap-4">
          {formError && <Alert>{formError}</Alert>}
          <Field label="Nama cabang *">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kode" hint="Huruf/angka, maks. 8. Muncul di nomor dokumen.">
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} maxLength={8} />
            </Field>
            <Field label="Kota">
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </Field>
          </div>
          <Field label="Telepon">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Alamat">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <div className="flex items-center gap-3 text-sm">
            <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Cabang aktif" />
            Cabang aktif
          </div>
        </form>
      </Modal>
    </Card>
  );
}

/* ── Modul ──────────────────────────────────────────────────────────────── */

function ModulesTab({ tenant, onSaved }: { tenant: TenantDetail; onSaved: (t: TenantDetail) => void }) {
  const toast = useToast();
  const [modules, setModules] = useState<ModuleOption[] | null>(null);
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<ModuleOption[]>("/modules").then((list) => {
      setModules(list);
      setEnabled(new Set(list.map((m) => m.key).filter((k) => !(tenant.disabledModules ?? []).includes(k))));
    });
  }, [tenant.disabledModules]);

  if (!modules) return <Spinner />;

  const fromPackage = tenant.package ? new Set(tenant.package.modules) : null;
  const differs = fromPackage && modules.some((m) => fromPackage.has(m.key) !== enabled.has(m.key));

  async function save() {
    setBusy(true);
    try {
      onSaved(await api<TenantDetail>(`/tenants/${tenant._id}/modules`, { method: "PATCH", body: { enabledModules: [...enabled] } }));
      toast("Modul disimpan. Menu tenant berubah dalam ±1 menit.");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="Modul aktif"
      actions={
        <>
          {fromPackage && (
            <Button variant="secondary" onClick={() => setEnabled(new Set(fromPackage))}>
              Samakan dengan paket
            </Button>
          )}
          <Button onClick={save} loading={busy}>
            Simpan modul
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-muted">
        Beranda, Pelanggan, dan Pengaturan selalu aktif. Modul yang dimatikan hilang dari menu tenant dan ditolak oleh server.
        {differs && " Pilihan di sini berbeda dari isi paket."}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => (
          <li key={m.key} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
            <span className="text-sm font-medium">
              {m.label}
              {fromPackage && !fromPackage.has(m.key) && <span className="ml-2 text-xs text-muted">(di luar paket)</span>}
            </span>
            <Switch
              checked={enabled.has(m.key)}
              label={m.label}
              onChange={(v) => {
                const next = new Set(enabled);
                if (v) next.add(m.key);
                else next.delete(m.key);
                setEnabled(next);
              }}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── Identitas & pemilik ────────────────────────────────────────────────── */

function ProfileTab({ tenant, onSaved }: { tenant: TenantDetail; onSaved: (t: TenantDetail) => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: tenant.name, legalName: tenant.legalName ?? "", taxId: tenant.taxId ?? "", timezone: tenant.timezone });
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved(await api<TenantDetail>(`/tenants/${tenant._id}`, { method: "PATCH", body: form }));
      toast("Identitas disimpan");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Identitas usaha">
        <form onSubmit={save} className="grid gap-4">
          <Field label="Nama usaha *" hint="Mengganti nama juga mengganti slug.">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} />
          </Field>
          <Field label="Nama badan usaha">
            <Input value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} maxLength={160} />
          </Field>
          <Field label="NPWP">
            <Input value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} maxLength={40} />
          </Field>
          <Field label="Zona waktu">
            <Select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
              <option value="Asia/Jakarta">WIB — Asia/Jakarta</option>
              <option value="Asia/Makassar">WITA — Asia/Makassar</option>
              <option value="Asia/Jayapura">WIT — Asia/Jayapura</option>
            </Select>
          </Field>
          <div className="flex justify-end">
            <Button type="submit" loading={busy}>
              Simpan identitas
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Akun pemilik (Owner)">
        {tenant.owners.length === 0 ? (
          <p className="text-sm text-muted">Tidak ada akun dengan peran Owner.</p>
        ) : (
          <ul className="divide-y divide-border">
            {tenant.owners.map((o) => (
              <li key={o._id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{o.fullName}</p>
                  <p className="text-sm text-muted">{o.email}</p>
                  <p className="text-xs text-muted tabular-nums">Terakhir masuk: {o.lastLoginAt ? date(o.lastLoginAt, true) : "belum pernah"}</p>
                </div>
                <Badge tone={o.status === "active" ? "success" : "neutral"}>{o.status === "active" ? "Aktif" : "Ditangguhkan"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
