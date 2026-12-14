"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Building2, ChevronDown, LayoutDashboard, LogOut, Menu, Package, PanelLeft, Server, UserCog } from "lucide-react";

import { useAuth } from "@/components/auth";
import { Spinner, cn } from "@/components/ui";

/*
  Bingkai mengikuti app tenant (PawCRM-Frontend › DashboardShell + Sidebar):
  bar navy h-14 selebar layar di atas, rail putih 250px di bawahnya yang bisa
  diciutkan jadi 68px (diingat di localStorage), drawer di HP.
*/

const NAV_SECTIONS = [
  {
    label: "Utama",
    items: [
      { href: "/", label: "Ringkasan", icon: LayoutDashboard },
      { href: "/tenants", label: "Tenant", icon: Building2 },
      { href: "/packages", label: "Paket langganan", icon: Package },
    ],
  },
  {
    label: "Sistem",
    items: [
      { href: "/server", label: "Server", icon: Server },
      { href: "/account", label: "Akun saya", icon: UserCog },
    ],
  },
];

const RAIL_KEY = "buloo-admin.rail.collapsed";
const railListeners = new Set<() => void>();
function subscribeRail(cb: () => void) {
  railListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    railListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function railCollapsed() {
  try {
    return window.localStorage.getItem(RAIL_KEY) === "1";
  } catch {
    return false;
  }
}
function setRailCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(RAIL_KEY, next ? "1" : "0");
  } catch {
    /* gagal mengingat bukan alasan menggagalkan klik */
  }
  railListeners.forEach((n) => n());
}

const BAR_BUTTON =
  "inline-flex size-9 items-center justify-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-secondary/60";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, loading } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeRail, railCollapsed, () => false);

  if (loading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-full">
      <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-3 bg-primary px-3 text-white sm:px-4">
        <button type="button" onClick={() => setMenuOpen(true)} className={cn(BAR_BUTTON, "md:hidden")} aria-label="Buka menu">
          <Menu className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setRailCollapsed(!collapsed)}
          className={cn(BAR_BUTTON, "hidden md:inline-flex")}
          aria-label={collapsed ? "Lebarkan menu" : "Ciutkan menu"}
          aria-pressed={collapsed}
          title={collapsed ? "Lebarkan menu" : "Ciutkan menu"}
        >
          <PanelLeft className="size-5" />
        </button>
        <Image src="/brand/buloo-logo-reversed.svg" alt="Buloo" width={82} height={24} priority className="h-6 w-auto" />
        <span className="ml-1 hidden items-center border-l border-white/20 pl-3.5 text-sm font-semibold text-white/85 md:flex">Admin Buloo</span>
        <div className="ml-auto">
          <AccountMenu />
        </div>
      </header>

      {menuOpen && <div className="fixed inset-0 z-30 bg-foreground/40 md:hidden" aria-hidden="true" onClick={() => setMenuOpen(false)} />}

      <nav
        className={cn(
          "fixed top-14 bottom-0 left-0 z-40 w-[250px] overflow-x-hidden overflow-y-auto border-r border-border bg-surface px-3 pt-2 pb-5 transition-[transform,width] md:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "md:w-[68px] md:px-2.5" : "md:w-[250px]",
        )}
        aria-label="Menu utama"
      >
        {NAV_SECTIONS.map((section, index) => (
          <div key={section.label} className={index === 0 ? "pt-0.5" : "mt-3 border-t border-border pt-3.5"}>
            <p className={cn("px-3 pb-2 text-xs font-semibold text-muted", collapsed && "md:sr-only")}>{section.label}</p>
            {section.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group/row relative mb-0.5 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] transition-colors focus-visible:ring-[3px] focus-visible:ring-secondary/50 focus-visible:outline-none",
                    collapsed && "md:justify-center md:gap-0 md:px-0",
                    active ? "bg-navy-100 font-semibold text-primary" : "font-medium text-muted hover:bg-navy-100 hover:text-foreground",
                  )}
                >
                  <Icon className="size-5 flex-none" />
                  <span className={cn("flex-1 truncate", collapsed && "md:hidden")}>{label}</span>
                  {collapsed && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-full z-50 ml-2.5 hidden rounded-md bg-navy-800 px-2.5 py-1.5 text-xs whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover/row:opacity-100 md:block"
                    >
                      {label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <main className={cn("pt-14 transition-[margin-left]", collapsed ? "md:ml-[68px]" : "md:ml-[250px]")}>
        <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
      </main>
    </div>
  );
}

/** Sama seperti UserMenu tenant: lingkaran inisial + nama, menu turun berisi akun & keluar. */
function AccountMenu() {
  const { admin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!admin) return null;
  const initials = admin.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1 text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-[3px] focus-visible:ring-secondary/60 focus-visible:outline-none"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white">{initials}</span>
        <span className="hidden text-sm font-medium sm:inline">{admin.fullName}</span>
        <ChevronDown className="size-4 opacity-70" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg">
          <div className="border-b border-border px-4 py-2.5">
            <p className="truncate text-sm font-medium text-foreground">{admin.fullName}</p>
            <p className="truncate text-xs text-muted">{admin.email}</p>
          </div>
          <Link href="/account" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-primary/5">
            <UserCog className="size-4 text-muted" /> Akun saya
          </Link>
          <button type="button" role="menuitem" onClick={logout} className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-sm text-danger hover:bg-danger/10">
            <LogOut className="size-4" /> Keluar
          </button>
        </div>
      )}
    </div>
  );
}
