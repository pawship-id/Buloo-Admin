"use client";

import { useState } from "react";

/**
 * Grafik garis kecil tanpa library — cukup untuk tren disk/memori/DB per 15
 * menit. Setiap seri punya warna DAN nama di legenda, dan tooltip menyebut
 * angkanya, jadi warna tidak pernah jadi satu-satunya penanda.
 */
export interface Series {
  key: string;
  label: string;
  /** Kelas warna garis, mis. "stroke-primary". */
  strokeClass: string;
  dotClass: string;
  values: (number | null)[];
  format: (v: number) => string;
}

const W = 720;
const H = 240;
const PAD = { top: 12, right: 16, bottom: 30, left: 64 };

export function TrendChart({ times, series, max, yFormat }: { times: string[]; series: Series[]; max?: number; yFormat: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (times.length < 2) {
    return <p className="py-10 text-center text-sm text-muted">Belum cukup data. Sampel dicatat tiap 15 menit — cek lagi nanti.</p>;
  }

  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const top = max ?? Math.max(1, ...all) * 1.1;
  const x = (i: number) => PAD.left + (i / (times.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const label = (t: string) =>
    new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-4 text-sm">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span className={`inline-block size-2.5 rounded-full ${s.dotClass}`} /> {s.label}
          </span>
        ))}
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Grafik tren" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" className="fill-muted text-[16px]">
                {yFormat(t)}
              </text>
            </g>
          ))}
          {[0, Math.floor((times.length - 1) / 2), times.length - 1].map((i) => (
            <text key={i} x={x(i)} y={H - 10} textAnchor={i === 0 ? "start" : i === times.length - 1 ? "end" : "middle"} className="fill-muted text-[16px]">
              {label(times[i])}
            </text>
          ))}
          {series.map((s) => {
            const d = s.values
              .map((v, i) => (v == null ? null : `${x(i)},${y(v)}`))
              .filter(Boolean)
              .join(" L ");
            return <path key={s.key} d={`M ${d}`} fill="none" strokeWidth={2} strokeLinejoin="round" className={s.strokeClass} />;
          })}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} className="stroke-muted" strokeDasharray="3 3" />}
          {times.map((_, i) => (
            <rect
              key={i}
              x={x(i) - (W - PAD.left - PAD.right) / (times.length - 1) / 2}
              y={PAD.top}
              width={(W - PAD.left - PAD.right) / (times.length - 1)}
              height={H - PAD.top - PAD.bottom}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md"
            style={{ left: `${Math.min(70, (x(hover) / W) * 100)}%` }}
          >
            <p className="mb-1 font-semibold tabular-nums">{label(times[hover])}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2 tabular-nums">
                <span className={`inline-block size-2 rounded-full ${s.dotClass}`} /> {s.label}: {s.values[hover] == null ? "—" : s.format(s.values[hover] as number)}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
