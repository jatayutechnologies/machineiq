"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

const DEMO_ACCOUNTS = [
  { label: "Acme Owner", role: "Organisation Owner", email: "owner@acmemfg.demo" },
  { label: "Super Admin", role: "Platform Admin", email: "superadmin@machineiq.demo" },
  { label: "Maintenance Lead", role: "Maintenance Manager", email: "maintenance@acmemfg.demo" },
  { label: "Tenant B Owner", role: "Bharat Precision (RLS Test)", email: "owner@bharatprecision.demo" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@acmemfg.demo");
  const [password, setPassword] = useState("MachineIQ@2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function doLogin(eMail: string, pwd: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: eMail, password: pwd }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        router.push(data.user?.isPlatformAdmin ? "/admin" : "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F5F7FA] dark:bg-[#070D18]">
      <div className="hidden lg:flex lg:col-span-5 bg-[#0B1220] text-white p-12 flex-col justify-between border-r border-slate-800">
        <Link href="/"><BrandMark inverted /></Link>
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-[-0.02em] leading-tight">
            Intelligence Behind Every Machine.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Access your multi-tenant manufacturing workspace to monitor equipment health,
            production orders, OEE breakdowns, preventive maintenance, and seeded simulation
            sessions.
          </p>
          <div className="pt-4 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Strict organisation-level tenant isolation · HMAC-signed HttpOnly sessions</span>
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Demo Mode active — all seeded operational readings are labelled as synthetic data.
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-4">
            <Link href="/"><BrandMark /></Link>
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
              Sign in to MachineIQ
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Enter your credentials or select a pre-seeded demo role below.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              doLogin(email, password);
            }}
            className="miq-card p-6 space-y-4"
          >
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="miq-input"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="miq-input"
              />
            </div>

            {error && (
              <div className="text-xs text-[#DC2626] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Sign In
            </button>
          </form>

          <div className="miq-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick Demo Accounts (Password: <span className="font-mono">MachineIQ@2026</span>)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("MachineIQ@2026");
                    doLogin(acc.email, "MachineIQ@2026");
                  }}
                  className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                >
                  <div className="text-xs font-semibold text-[#0B1220] dark:text-white">
                    {acc.label}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            New manufacturing unit?{" "}
            <Link href="/register" className="text-[#2563EB] font-medium hover:underline">
              Register your organisation
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
