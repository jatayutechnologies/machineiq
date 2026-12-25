"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Cpu,
  CreditCard,
  FileDown,
  Gauge,
  Layers,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useTheme } from "./ThemeProvider";
import type { SessionPayload } from "@/lib/types";
import { ROLE_LABELS, cn } from "@/lib/utils";

const MAIN_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/dashboard/machines", label: "Machines", icon: Cpu },
  { href: "/dashboard/production", label: "Production", icon: Layers },
  { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/dashboard/quality", label: "Quality", icon: ClipboardCheck },
  { href: "/dashboard/energy", label: "Energy", icon: Zap },
  { href: "/dashboard/analytics", label: "OEE & Analytics", icon: Gauge },
  { href: "/dashboard/simulation", label: "Simulation", icon: Activity },
  { href: "/dashboard/alerts", label: "Alerts", icon: Bell },
  { href: "/dashboard/reports", label: "Reports", icon: FileDown },
];

const ORG_NAV = [
  { href: "/dashboard/users", label: "Users & Roles", icon: Users },
  { href: "/dashboard/organisation", label: "Organisation", icon: Building2 },
  { href: "/dashboard/billing", label: "Subscription", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: ShieldAlert },
  { href: "/admin/organisations", label: "Organisations", icon: Building2 },
  { href: "/admin/users", label: "All Users", icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/admin/system-logs", label: "System Logs", icon: Activity },
];

export function AppShell({
  session,
  unreadAlerts = 0,
  isAdminShell = false,
  children,
}: {
  session: SessionPayload;
  unreadAlerts?: number;
  isAdminShell?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" || href === "/admin"
      ? pathname === href
      : pathname.startsWith(href);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const crumbParts = pathname.split("/").filter(Boolean);

  const sidebarContent = (
    <div className="flex flex-col h-screen max-h-screen overflow-hidden bg-[#0B1220] text-slate-300 w-64 border-r border-slate-800/90">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/90 shrink-0">
        <Link href={isAdminShell ? "/admin" : "/dashboard"}>
          <BrandMark inverted />
        </Link>
        <button
          type="button"
          className="lg:hidden text-slate-400 hover:text-white"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-5">
        {isAdminShell ? (
          <div>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Platform Super Admin
            </p>
            <nav className="space-y-0.5">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-[#2563EB] text-white"
                        : "text-slate-300 hover:bg-[#162235] hover:text-white"
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="mt-6 pt-4 border-t border-slate-800">
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-blue-400 hover:bg-[#162235]"
              >
                <BarChart3 className="w-4 h-4" />
                <span>Switch to Tenant Dashboard</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Operations
              </p>
              <nav className="space-y-0.5">
                {MAIN_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[#2563EB] text-white"
                          : "text-slate-300 hover:bg-[#162235] hover:text-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.href === "/dashboard/alerts" && unreadAlerts > 0 && (
                        <span className="text-[10px] font-mono font-semibold bg-[#DC2626] text-white px-1.5 py-0.5 rounded-full">
                          {unreadAlerts}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Governance
              </p>
              <nav className="space-y-0.5">
                {ORG_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[#2563EB] text-white"
                          : "text-slate-300 hover:bg-[#162235] hover:text-white"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {session.isPlatformAdmin && (
              <div className="pt-2 border-t border-slate-800">
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] font-medium text-amber-300 hover:bg-[#162235]"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Super Admin Console</span>
                </Link>
              </div>
            )}
          </>
        )}
      </div>

      <div className="p-3.5 border-t border-slate-800/90 space-y-2.5 shrink-0 bg-[#0B1220]">
        <div className="px-2">
          <div className="text-xs font-semibold text-white truncate">
            {session.fullName}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {ROLE_LABELS[session.roleCode]}
          </div>
          <div className="text-[10px] text-blue-400 truncate mt-0.5">
            {session.organisationName}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-[#162235] hover:bg-slate-700 hover:text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--miq-bg)] text-[var(--miq-text)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-40 w-64 bg-[#0B1220]">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate" aria-label="Breadcrumb">
              {crumbParts.map((part, idx) => (
                <span key={`${part}-${idx}`} className="flex items-center gap-1.5 capitalize">
                  {idx > 0 && <span>/</span>}
                  <span className={idx === crumbParts.length - 1 ? "font-semibold text-[#0B1220] dark:text-white" : ""}>
                    {part.replace(/-/g, " ")}
                  </span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              title="Demonstration data environment — synthetic readings are separated from real hardware measurements"
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md border border-amber-300/80 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
            >
              DEMO DATA
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/dashboard/alerts"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              aria-label="Alerts"
            >
              <Bell className="w-4 h-4" />
              {unreadAlerts > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DC2626]" />
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
