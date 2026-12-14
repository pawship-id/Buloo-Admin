"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, Database, HardDrive, MemoryStick, RefreshCw } from "lucide-react";

import { Alert, Button, Card, LevelBadge, PageHeading, Spinner, Table, Td, Th, UsageBar, cn } from "@/components/ui";
import { TrendChart } from "@/components/TrendChart";
import { api } from "@/lib/api";
import { bytes, date, duration, num } from "@/lib/format";
import type { HistoryPoint, SystemSnapshot } from "@/lib/types";

const AUTO_REFRESH_MS = 30_000;
const RANGES = [
  { key: "24h", label: "24 jam" },
  { key: "7d", label: "7 hari" },
  { key: "30d", label: "30 hari" },
] as const;

export default function ServerPage() {
  const [snap, setSnap] = useState<SystemSnapshot | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("24h");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async (force = false) => {
    try {
      const data = await api<SystemSnapshot>("/system", { query: { refresh: force } });
      setSnap(data);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  async function remeasure() {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }

  useEffect(() => {
    const fetchSnapshot = () =>
      api<SystemSnapshot>("/system")
        .then((data) => {
          setSnap(data);
          setError("");
        })
        .catch((e) => setError(e.message));
    fetchSnapshot();
    const t = setInterval(fetchSnapshot, AUTO_REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    api<HistoryPoint[]>("/system/history", { query: { range } }).then(setHistory).catch(() => setHistory([]));
  }, [range]);

  if (!snap) return error ? <Alert>{error}</Alert> : <Spinner />;

  const times = history.map((h) => h.takenAt);
  const collections = showAll ? snap.collections.items : snap.collections.items.slice(0, 10);

  return (
    <>
      <PageHeading
        title="Server"
        description={
          <span className="tabular-nums">
            {snap.host.hostname} · diperbarui {date(snap.takenAt, true)} · otomatis tiap 30 detik
          </span>
        }
        actions={
          <Button variant="secondary" onClick={remeasure} loading={refreshing}>
            {!refreshing && <RefreshCw className="size-4" />} Ukur ulang sekarang
          </Button>
        }
      />

      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {snap.alerts.length > 0 && (
        <div className="mb-6 flex flex-col gap-2">
          {snap.alerts.map((a) => (
            <Alert key={a.message} tone={a.level === "critical" ? "danger" : "warning"}>
              {a.message}
            </Alert>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <UsageCard icon={<HardDrive className="size-5" />} title="Disk" percent={snap.disk.percent} level={snap.disk.level} caption={`${bytes(snap.disk.used)} terpakai dari ${bytes(snap.disk.total)} · sisa ${bytes(snap.disk.available)}`} />
        <UsageCard icon={<MemoryStick className="size-5" />} title="Memori" percent={snap.memory.percent} level={snap.memory.level} caption={`${bytes(snap.memory.used)} dari ${bytes(snap.memory.total)} · proses API ${bytes(snap.process.rss)}`} />
        <UsageCard
          icon={<Cpu className="size-5" />}
          title="Beban CPU"
          percent={snap.cpu.percent}
          level={snap.cpu.level}
          caption={`Load ${snap.cpu.load1.toFixed(2)} / ${snap.cpu.load5.toFixed(2)} / ${snap.cpu.load15.toFixed(2)} · ${snap.cpu.count} vCPU`}
        />
      </div>

      <Card
        className="mt-6"
        title="Tren"
        actions={
          <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Rentang waktu">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                aria-pressed={range === r.key}
                className={cn("h-8 cursor-pointer rounded-md px-3 text-sm font-semibold", range === r.key ? "bg-primary text-white" : "text-muted hover:text-foreground")}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid gap-8 xl:grid-cols-2">
          <div>
            <h3 className="mb-2 text-base font-bold">Disk, memori & CPU (%)</h3>
            <TrendChart
              times={times}
              max={100}
              yFormat={(v) => `${Math.round(v)}%`}
              series={[
                { key: "disk", label: "Disk", strokeClass: "stroke-primary", dotClass: "bg-primary", values: history.map((h) => h.diskPercent), format: (v) => `${v}%` },
                { key: "mem", label: "Memori", strokeClass: "stroke-secondary", dotClass: "bg-secondary", values: history.map((h) => h.memPercent), format: (v) => `${v}%` },
                { key: "cpu", label: "CPU", strokeClass: "stroke-success-fill", dotClass: "bg-success-fill", values: history.map((h) => h.cpuPercent), format: (v) => `${v}%` },
              ]}
            />
          </div>
          <div>
            <h3 className="mb-2 text-base font-bold">Ukuran database</h3>
            <TrendChart
              times={times}
              yFormat={(v) => bytes(v)}
              series={[{ key: "db", label: "Database (data + index)", strokeClass: "stroke-primary", dotClass: "bg-primary", values: history.map((h) => h.dbSize || null), format: bytes }]}
            />
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Folder yang bisa membesar">
          <p className="mb-3 text-xs text-muted tabular-nums">Diukur {date(snap.folders.measuredAt, true)} (disimpan 5 menit)</p>
          <ul className="divide-y divide-border">
            {snap.folders.items.map((f) => (
              <li key={f.key} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{f.label}</p>
                  <p className="truncate text-xs text-muted" title={f.path}>
                    {f.path}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{f.size == null ? "Tidak ada" : bytes(f.size)}</span>
              </li>
            ))}
          </ul>
          {snap.disk.level !== "ok" && (
            <p className="mt-3 text-sm text-muted">
              Tips: <code>pm2 flush</code> untuk mengosongkan log, <code>sudo apt clean</code>, atau perbesar disk di Google Cloud Console.
            </p>
          )}
        </Card>

        <Card title="Info server">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted">Host</dt>
            <dd>{snap.host.hostname}</dd>
            <dt className="text-muted">Sistem</dt>
            <dd>
              {snap.host.platform} ({snap.host.arch})
            </dd>
            <dt className="text-muted">CPU</dt>
            <dd>{snap.cpu.model ?? "—"}</dd>
            <dt className="text-muted">Server menyala</dt>
            <dd>{duration(snap.host.uptimeSeconds)}</dd>
            <dt className="text-muted">API menyala</dt>
            <dd>{duration(snap.host.processUptimeSeconds)}</dd>
            <dt className="text-muted">Node.js</dt>
            <dd className="tabular-nums">{snap.host.nodeVersion}</dd>
            <dt className="text-muted">Mode</dt>
            <dd>{snap.host.nodeEnv}</dd>
            <dt className="text-muted">Penyimpanan media</dt>
            <dd>{snap.host.mediaDriver === "gcs" ? "Google Cloud Storage (bukan disk server)" : snap.host.mediaDriver === "local" ? "Disk server" : snap.host.mediaDriver}</dd>
          </dl>
        </Card>
      </div>

      <Card className="mt-6" title={<span className="flex items-center gap-2"><Database className="size-5" /> Database MongoDB</span>}>
        {snap.database ? (
          <>
            <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Mini label="Total (data + index)" value={bytes(snap.database.totalSize)} />
              <Mini label="Data" value={bytes(snap.database.dataSize)} caption={`tersimpan ${bytes(snap.database.storageSize)}`} />
              <Mini label="Index" value={bytes(snap.database.indexSize)} />
              <Mini label="Dokumen" value={num(snap.database.objects)} caption={`${num(snap.database.collections)} koleksi · ${snap.database.name}`} />
            </div>
            {snap.database.fsTotalSize && snap.database.fsUsedSize && (
              <div className="mb-5">
                <p className="mb-1 text-sm">Disk database: {bytes(snap.database.fsUsedSize)} dari {bytes(snap.database.fsTotalSize)}</p>
                <UsageBar percent={(snap.database.fsUsedSize / snap.database.fsTotalSize) * 100} level="ok" />
              </div>
            )}
            <p className="mb-2 text-xs text-muted tabular-nums">Koleksi terbesar · diukur {date(snap.collections.measuredAt, true)}</p>
            <Table
              head={
                <>
                  <Th>Koleksi</Th>
                  <Th right>Dokumen</Th>
                  <Th right>Data</Th>
                  <Th right>Tersimpan</Th>
                  <Th right>Index</Th>
                </>
              }
            >
              {collections.map((c) => (
                <tr key={c.name}>
                  <Td>{c.name}</Td>
                  <Td right>{num(c.count)}</Td>
                  <Td right>{bytes(c.dataSize)}</Td>
                  <Td right>{bytes(c.storageSize)}</Td>
                  <Td right>{bytes(c.indexSize)}</Td>
                </tr>
              ))}
            </Table>
            {snap.collections.items.length > 10 && (
              <button type="button" onClick={() => setShowAll(!showAll)} className="mt-3 cursor-pointer text-sm font-semibold text-primary hover:underline">
                {showAll ? "Tampilkan 10 terbesar" : `Tampilkan semua ${snap.collections.items.length} koleksi`}
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">Statistik database tidak terbaca.</p>
        )}
      </Card>
    </>
  );
}

function UsageCard({ icon, title, percent, level, caption }: { icon: React.ReactNode; title: string; percent: number; level: "ok" | "warning" | "critical"; caption: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-muted">
          {icon} {title}
        </span>
        <LevelBadge level={level} />
      </div>
      <p className="mb-2 text-2xl font-semibold tabular-nums">{percent}%</p>
      <UsageBar percent={percent} level={level} />
      <p className="mt-2 text-xs text-muted tabular-nums">{caption}</p>
    </div>
  );
}

function Mini({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="rounded-xl bg-background p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {caption && <p className="text-xs text-muted">{caption}</p>}
    </div>
  );
}
