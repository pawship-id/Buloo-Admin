"use client";

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Loader2, X } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

import type { Tone } from "@/lib/format";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ── Button ─────────────────────────────────────────────────────────────── */

type Variant = "default" | "secondary" | "ghost" | "destructive";

const VARIANTS: Record<Variant, string> = {
  default: "bg-primary text-white hover:bg-primary-hover",
  secondary: "border-[1.5px] border-primary bg-surface text-primary hover:bg-navy-100",
  ghost: "text-primary hover:bg-navy-100",
  destructive: "bg-danger text-white hover:opacity-90",
};

export function Button({
  variant = "default",
  size = "default",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "default" | "lg"; loading?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "h-8 px-3",
        size === "default" && "h-9 px-4",
        size === "lg" && "h-10 px-5",
        VARIANTS[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/* ── Card ───────────────────────────────────────────────────────────────── */

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-border bg-surface p-5 shadow-sm", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeading({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ── Badge — selalu ada kata, warna tidak pernah sendirian ──────────────── */

const TONES: Record<Tone, string> = {
  neutral: "bg-tint-neutral text-foreground",
  info: "bg-tint-info text-primary",
  success: "bg-tint-success text-success",
  warning: "bg-tint-warning text-warning",
  danger: "bg-tint-danger text-danger-ink",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONES[tone])}>{children}</span>;
}

/* ── Form fields ────────────────────────────────────────────────────────── */

const control =
  "w-full rounded-md border border-border bg-surface px-3 text-sm transition placeholder:text-muted hover:border-primary/40 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-secondary/50 focus-visible:outline-none disabled:bg-tint-neutral";

export function Field({ label, hint, error, children, className }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {error ? <span className="text-sm font-semibold text-danger-ink">{error}</span> : hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-20 py-2", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(control, "h-10 cursor-pointer", className)} {...props}>
      {children}
    </select>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-border",
      )}
    >
      <span className={cn("inline-block size-5 rounded-full bg-surface shadow transition", checked ? "translate-x-5.5" : "translate-x-0.5")} />
    </button>
  );
}

/* ── Feedback ───────────────────────────────────────────────────────────── */

export function Alert({ tone = "danger", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cn("rounded-xl px-4 py-3 text-sm font-medium", TONES[tone])}>{children}</div>;
}

export function Spinner({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-900/40 p-4 sm:items-center" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("my-8 w-full rounded-2xl bg-surface shadow-lg", wide ? "max-w-3xl" : "max-w-lg")}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-m-2 cursor-pointer rounded-lg p-2 text-muted hover:bg-navy-100">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/* ── Table ──────────────────────────────────────────────────────────────── */

export function Table({ head, children, empty }: { head: ReactNode; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-background text-left text-xs font-semibold text-muted">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return <th className={cn("px-4 py-2.5 whitespace-nowrap", right && "text-right")}>{children}</th>;
}

export function Td({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) {
  return <td className={cn("px-4 py-2.5 align-middle", right && "text-right tabular-nums", className)}>{children}</td>;
}

/* ── Stat tile & usage bar ──────────────────────────────────────────────── */

export function StatTile({ label, value, caption }: { label: string; value: ReactNode; caption?: ReactNode }) {
  return (
    <div className="@container rounded-2xl border border-border bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-xl font-semibold tabular-nums @[15rem]:text-2xl">{value}</p>
      {caption && <p className="mt-1 text-xs text-muted">{caption}</p>}
    </div>
  );
}

const LEVEL_FILL = { ok: "bg-success-fill", warning: "bg-secondary", critical: "bg-danger" } as const;
const LEVEL_WORD = { ok: "Aman", warning: "Perlu dicek", critical: "Kritis" } as const;
const LEVEL_TONE: Record<string, Tone> = { ok: "success", warning: "warning", critical: "danger" };

export function UsageBar({ percent, level }: { percent: number; level: keyof typeof LEVEL_FILL }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-tint-neutral" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all", LEVEL_FILL[level] ?? LEVEL_FILL.ok)} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  );
}

export function LevelBadge({ level }: { level: string }) {
  return <Badge tone={LEVEL_TONE[level] ?? "neutral"}>{LEVEL_WORD[level as keyof typeof LEVEL_WORD] ?? level}</Badge>;
}
