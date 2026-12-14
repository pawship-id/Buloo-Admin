"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";

import { Alert, Badge, Button, Card, LevelBadge, PageHeading, Spinner, StatTile, UsageBar } from "@/components/ui";
import { api } from "@/lib/api";
import { bytes, date, num, STATUS_LABELS, STATUS_TONES } from "@/lib/format";
import type { Overview } from "@/lib/types";

export default function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Overview>("/overview").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Spinner />;

  const active = (data.byStatus.active ?? 0) + (data.byStatus.trialing ?? 0);

  return (
    <>
      <PageHeading
        title="Ringkasan"
        description="Semua tenant Buloo dalam satu layar."
        actions={
          <Link href="/tenants/new">
            <Button>
              <Plus className="size-4" /> Tenant baru
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Tenant" value={num(data.totalTenants)} caption={`${num(active)} aktif atau masa coba`} />
        <StatTile label="Cabang" value={num(data.totalBranches)} caption="Di semua tenant" />
        <StatTile label="Pengguna" value={num(data.totalUsers)} caption="Akun staf di semua tenant" />
        <StatTile
          label="Perlu perhatian"
          value={num((data.byStatus.past_due ?? 0) + (data.byStatus.suspended ?? 0))}
          caption="Telat bayar atau ditangguhkan"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Tenant terbaru" className="lg:col-span-2" actions={<Link href="/tenants" className="text-sm font-semibold text-primary hover:underline">Lihat semua</Link>}>
          {data.recent.length === 0 ? (
            <p className="text-sm text-muted">
              Belum ada tenant. <Link href="/tenants/new" className="font-semibold text-primary hover:underline">Tambah yang pertama →</Link>
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recent.map((t) => (
                <li key={t._id}>
                  <Link href={`/tenants/${t._id}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                    <div>
                      <p className="font-semibold">{t.name}</p>
                      <p className="text-xs text-muted tabular-nums">
                        {t.code} · dibuat {date(t.createdAt)}
                      </p>
                    </div>
                    <Badge tone={STATUS_TONES[t.subscription.status]}>{STATUS_LABELS[t.subscription.status] ?? t.subscription.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card title="Server" actions={<Link href="/server" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Detail <ArrowRight className="size-4" /></Link>}>
            {data.server ? (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span>Disk</span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {data.server.disk.percent}% <LevelBadge level={data.server.disk.level} />
                    </span>
                  </div>
                  <UsageBar percent={data.server.disk.percent} level={data.server.disk.level} />
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    {bytes(data.server.disk.used)} dari {bytes(data.server.disk.total)}
                  </p>
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span>Memori</span>
                    <span className="tabular-nums">{data.server.memory.percent}%</span>
                  </div>
                  <UsageBar percent={data.server.memory.percent} level={data.server.memory.level} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">Data server belum terbaca.</p>
            )}
          </Card>

          <Card title="Paket" actions={<Link href="/packages" className="text-sm font-semibold text-primary hover:underline">Kelola</Link>}>
            {data.packages.length === 0 ? (
              <p className="text-sm text-muted">
                Belum ada paket. <Link href="/packages" className="font-semibold text-primary hover:underline">Buat yang pertama →</Link>
              </p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {data.packages.map((p) => (
                  <li key={p._id} className="flex items-center justify-between">
                    <span>
                      {p.name} {!p.isActive && <Badge>Nonaktif</Badge>}
                    </span>
                    <span className="text-muted tabular-nums">{num(p.tenantCount)} tenant</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
