"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";
import { formatCurrencyINR, formatDate } from "@/lib/utils";

export default function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<{ id: string; organisation_name: string; plan_code: string; billing_cycle: string; status: string; mode: string; current_period_end: string; plan: { monthly_price_inr: number; annual_price_inr: number } | null }[] | null>(null);

  useEffect(() => {
    fetch("/api/admin").then((r) => r.json()).then((d) => setSubs(d.subscriptions ?? []));
  }, []);

  if (!subs) return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading subscriptions...</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Platform Subscriptions" subtitle="All tenant subscriptions (currently running in demo_test mode)." />
      <div className="miq-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Organisation</th>
              <th className="px-4 py-3 text-left">Plan</th>
              <th className="px-4 py-3 text-left">Cycle</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-left">Mode</th>
              <th className="px-4 py-3 text-left">Period End</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {subs.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.organisation_name}</td>
                <td className="px-4 py-3 font-mono text-xs uppercase">{s.plan_code}</td>
                <td className="px-4 py-3 text-xs capitalize">{s.billing_cycle}</td>
                <td className="px-4 py-3 text-right font-mono text-xs">
                  {s.plan ? formatCurrencyINR(s.billing_cycle === "annual" ? s.plan.annual_price_inr : s.plan.monthly_price_inr) : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-amber-700 dark:text-amber-400">{s.mode}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{formatDate(s.current_period_end)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
