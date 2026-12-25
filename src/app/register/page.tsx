"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { INDUSTRIES } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    organisationName: "",
    industry: INDUSTRIES[0]!,
    city: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to register organisation.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F7FA] dark:bg-[#070D18]">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <Link href="/"><BrandMark /></Link>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
            Create your organisation workspace
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Provision an isolated multi-tenant environment with starter department, line, and demo simulation engine.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="miq-card p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Your Full Name *
              </label>
              <input
                id="reg-name"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="miq-input"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Work Email *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="miq-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-org" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Organisation / Factory Name *
            </label>
            <input
              id="reg-org"
              required
              value={form.organisationName}
              onChange={(e) => setForm({ ...form, organisationName: e.target.value })}
              placeholder="e.g. Apex Engineering Works Pvt. Ltd."
              className="miq-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-ind" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Industry *
              </label>
              <select
                id="reg-ind"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="miq-input"
              >
                {INDUSTRIES.map((i) => (
                  <option key={i} value={i}>{i}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="reg-city" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                City
              </label>
              <input
                id="reg-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Pune"
                className="miq-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-pwd" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password (min. 8 characters) *
            </label>
            <input
              id="reg-pwd"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
            Create Organisation &amp; Enter Dashboard
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-[#2563EB] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
