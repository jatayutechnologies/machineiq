"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { INDUSTRIES } from "@/lib/utils";

export function DemoRequestForm() {
  const [form, setForm] = useState({
    full_name: "",
    work_email: "",
    company_name: "",
    industry: INDUSTRIES[0]!,
    machine_count_range: "10–50 machines",
    phone: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/demo-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit request.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="miq-card p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#16A34A] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-[#0B1220] dark:text-white">
          Demo request recorded
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Your inquiry for <strong>{form.company_name}</strong> has been stored in
          the MachineIQ admin queue. You can also explore the live demo workspace
          immediately using the Sign In page.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="miq-card p-6 sm:p-8 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Full Name *
          </label>
          <input
            id="dr-name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            placeholder="e.g. Rajesh Kulkarni"
            className="miq-input"
          />
        </div>
        <div>
          <label htmlFor="dr-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Work Email *
          </label>
          <input
            id="dr-email"
            type="email"
            required
            value={form.work_email}
            onChange={(e) => setForm({ ...form, work_email: e.target.value })}
            placeholder="name@company.com"
            className="miq-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-company" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Company Name *
          </label>
          <input
            id="dr-company"
            required
            value={form.company_name}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            placeholder="e.g. Precision Gears Pvt. Ltd."
            className="miq-input"
          />
        </div>
        <div>
          <label htmlFor="dr-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Phone
          </label>
          <input
            id="dr-phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98220 00000"
            className="miq-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-industry" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Industry Sector *
          </label>
          <select
            id="dr-industry"
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
            className="miq-input"
          >
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="dr-machines" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Equipment Count *
          </label>
          <select
            id="dr-machines"
            value={form.machine_count_range}
            onChange={(e) => setForm({ ...form, machine_count_range: e.target.value })}
            className="miq-input"
          >
            <option>1–10 machines</option>
            <option>10–50 machines</option>
            <option>50–200 machines</option>
            <option>200+ machines</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="dr-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Operational Goals / Notes
        </label>
        <textarea
          id="dr-msg"
          rows={4}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Tell us which lines, OEE targets, or maintenance workflows you want to evaluate..."
          className="miq-input"
        />
      </div>

      {error && (
        <p className="text-sm text-[#DC2626] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-medium text-sm py-2.5 px-4 rounded-lg transition-colors"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        Submit Demo Request
      </button>
    </form>
  );
}
