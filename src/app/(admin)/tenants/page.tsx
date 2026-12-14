"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";

import { Alert, Badge, Button, Card, Input, PageHeading, Select, Spinner, Table, Td, Th } from "@/components/ui";
import { api } from "@/lib/api";
import { date, num, STATUS_LABELS, STATUS_TONES } from "@/lib/format";
import type { Package, Paginated, TenantRow } from "@/lib/types";

const PAGE_SIZE = 25;

export default function TenantsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [packageId, setPackageId] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [packages, setPackages] = useState<Package[]>([]);
  const [data, setData] = useState<Paginated<TenantRow> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    api<Package[]>("/packages").then(setPackages).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<Paginated<TenantRow>>("/tenants", {
      query: { page, limit: PAGE_SIZE, search: debounced, status, packageId, includeDeleted },
    })
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [page, debounced, status, packageId, includeDeleted]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <>
      <PageHeading
        title="Tenant"
        description="Semua petshop yang memakai Buloo."
        actions={
          <Link href="/tenants/new">
            <Button>
              <Plus className="size-4" /> Tenant baru
            </Button>
          </Link>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input
              className="h-9 pl-9"
              placeholder="Cari nama, kode, atau slug"
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
              aria-label="Cari tenant"
            />
          </div>
          <Select className="h-9 w-auto" value={status} onChange={(e) => resetPage(setStatus)(e.target.value)} aria-label="Status">
            <option value="">Status: Semua</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                Status: {label}
              </option>
            ))}
          </Select>
          <Select className="h-9 w-auto" value={packageId} onChange={(e) => resetPage(setPackageId)(e.target.value)} aria-label="Paket">
            <option value="">Paket: Semua</option>
            <option value="none">Paket: Belum ada</option>
            {packages.map((p) => (
              <option key={p._id} value={p._id}>
                Paket: {p.name}
              </option>
            ))}
          </Select>
          <label className="flex h-9 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={includeDeleted} onChange={(e) => resetPage(setIncludeDeleted)(e.target.checked)} />
            Termasuk yang dihapus
          </label>
        </div>

        {error && <Alert>{error}</Alert>}
        {!data ? (
          <Spinner />
        ) : (
          <>
            <Table
              head={
                <>
                  <Th>Tenant</Th>
                  <Th>Paket</Th>
                  <Th>Status</Th>
                  <Th right>Cabang</Th>
                  <Th right>Pengguna</Th>
                  <Th>Dibuat</Th>
                </>
              }
              empty={
                data.items.length === 0 && (
                  <p className="p-6 text-center text-sm text-muted">
                    {debounced || status || packageId ? "Tidak ada tenant yang cocok dengan filter." : "Belum ada tenant. Tambah yang pertama →"}
                  </p>
                )
              }
            >
              {data.items.map((t) => (
                <tr key={t._id} className="cursor-pointer hover:bg-navy-100/50" onClick={() => router.push(`/tenants/${t._id}`)}>
                  <Td className="min-w-52">
                    <Link href={`/tenants/${t._id}`} className="font-semibold text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
                      {t.name}
                    </Link>
                    <p className="text-xs text-muted tabular-nums">
                      {t.code} · {t.slug}
                    </p>
                  </Td>
                  <Td>{t.packageName ?? <span className="text-muted">Belum ada</span>}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={STATUS_TONES[t.subscription.status]}>{STATUS_LABELS[t.subscription.status] ?? t.subscription.status}</Badge>
                      {t.deletedAt && <Badge tone="danger">Dihapus</Badge>}
                    </div>
                  </Td>
                  <Td right>{num(t.branchCount)}</Td>
                  <Td right>{num(t.userCount)}</Td>
                  <Td className="tabular-nums">{date(t.createdAt)}</Td>
                </tr>
              ))}
            </Table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
              <span className="tabular-nums">
                {data.pagination.total === 0
                  ? "0 tenant"
                  : `Menampilkan ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, data.pagination.total)} dari ${num(data.pagination.total)} tenant`}
              </span>
              {data.pagination.totalPages > 1 && (
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    Sebelumnya
                  </Button>
                  <Button variant="secondary" size="sm" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>
                    Berikutnya
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </Card>
    </>
  );
}
