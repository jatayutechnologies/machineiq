"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Info, Loader2 } from "lucide-react";
import { KpiCard, PageHeader } from "@/components/ui/DataUI";
import { formatCurrencyINR } from "@/lib/utils";
import type { PlanCode, SubscriptionPlan } from "@/lib/types";

interface BillingPayload {
  plans: SubscriptionPlan[];
  subscription: { plan_code: PlanCode; status: string; billing_cycle: string; mode: string; current_period_end: string } | null;
  currentPlan: SubscriptionPlan | null;
  usage: { machines: number; users: number; reportsThisMonth: number };
  billingModeNotice: string;
}

export default function BillingPage() {
  const [data, setData] = useState<BillingPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/subscriptions");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  async function selectPlan(plan_code: PlanCode) {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code, billing_cycle: "annual" }),
    });
    const d = await res.json();
    setMsg(res.ok ? `Subscription switched to ${plan_code.toUpperCase()} (demo/test mode — no payment processed).` : d.error || "Only Organisation Owner can change plan.");
    await load();
    setBusy(false);
  }

  if (!data) {
    return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading subscription...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription & Usage"
        subtitle={`Current Plan: ${data.currentPlan?.name ?? "Starter"} · Status: ${data.subscription?.status ?? "trialing"}`}
      />

      <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>{data.billingModeNotice}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Machines Used" value={`${data.usage.machines} / ${data.currentPlan?.max_machines ?? 10}`} />
        <KpiCard label="Team Members" value={`${data.usage.users} / ${data.currentPlan?.max_users ?? 5}`} />
        <KpiCard label="Reports Generated" value={`${data.usage.reportsThisMonth} / ${data.currentPlan?.max_monthly_reports ?? 20}`} />
      </div>

      {msg && <div className="text-xs px-4 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-200">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {data.plans.map((p) => {
          const isCurrent = data.subscription?.plan_code === p.code;
          return (
            <div
              key={p.id}
              className={`miq-card p-6 flex flex-col gap-4 ${isCurrent ? "border-[#2563EB] ring-1 ring-[#2563EB]" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{p.name}</h2>
                {isCurrent && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200">
                    Active
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold font-mono">{formatCurrencyINR(p.monthly_price_inr)}<span className="text-xs font-normal text-slate-500">/mo</span></div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={isCurrent || busy}
                onClick={() => selectPlan(p.code)}
                className={`w-full text-xs font-medium py-2 rounded-lg transition-colors ${
                  isCurrent
                    ? "bg-slate-100 text-slate-500 dark:bg-slate-800 cursor-default"
                    : "bg-[#2563EB] hover:bg-blue-700 text-white"
                }`}
              >
                {isCurrent ? "Current Plan" : `Switch to ${p.name} (Demo)`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
