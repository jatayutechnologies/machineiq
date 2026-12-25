"use client";

import { useEffect, useState } from "react";
import { Loader2, Sliders } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import { formatCurrencyINR, formatNumber } from "@/lib/utils";
import type { WhatIfResult } from "@/lib/simulation";

interface DashAnalytics {
  kpis: {
    oee: {
      availability_pct: number;
      performance_pct: number;
      quality_pct: number;
      oee_pct: number;
    };
  };
  lineStats: { id: string; code: string; name: string; oeePct: number; availabilityPct: number; performancePct: number; qualityPct: number }[];
  machinePerformance: {
    machine: { id: string; machine_code: string; name: string };
    oee: { availability_pct: number; performance_pct: number; quality_pct: number; oee_pct: number };
  }[];
}

export default function AnalyticsPage() {
  const [dash, setDash] = useState<DashAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const [inputs, setInputs] = useState({
    demandChangePct: 20,
    capacityReductionPct: 0,
    additionalDowntimeHours: 4,
    maintenanceDelayDays: 2,
    energyIncreasePct: 8,
  });
  const [whatIf, setWhatIf] = useState<WhatIfResult | null>(null);
  const [runningSim, setRunningSim] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setDash(d))
      .finally(() => setLoading(false));
  }, []);

  async function runScenario() {
    setRunningSim(true);
    const res = await fetch("/api/what-if", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inputs),
    });
    if (res.ok) setWhatIf(await res.json());
    setRunningSim(false);
  }

  useEffect(() => {
    runScenario();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading || !dash) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading OEE analytics...
      </div>
    );
  }

  const { oee } = dash.kpis;

  return (
    <div className="space-y-8">
      <PageHeader
        title="OEE & What-If Scenario Analytics"
        subtitle="Transparent formula: OEE = Availability × Performance × Quality"
        actions={<DemoBadge label="DEMO & ESTIMATED OUTPUTS" />}
      />

      {/* Module 07: OEE Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Overall OEE" value={`${oee.oee_pct.toFixed(1)}%`} tone="accent" subtext="Availability × Perf × Quality" />
        <KpiCard label="Availability" value={`${oee.availability_pct.toFixed(1)}%`} subtext="Run Time / Planned Time" />
        <KpiCard label="Performance" value={`${oee.performance_pct.toFixed(1)}%`} subtext="(Ideal Cycle × Units) / Run Time" />
        <KpiCard label="Quality" value={`${oee.quality_pct.toFixed(1)}%`} subtext="Good Units / Total Units" tone="success" />
      </div>

      <div className="miq-card p-5 space-y-4">
        <h2 className="text-base font-semibold">Production Line OEE Decomposition</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dash.lineStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="availabilityPct" name="Availability %" fill="#16A34A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="performancePct" name="Performance %" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="qualityPct" name="Quality %" fill="#0B1220" radius={[4, 4, 0, 0]} />
              <Bar dataKey="oeePct" name="OEE %" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Module 11: What-If Scenario Simulator */}
      <div className="miq-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#2563EB]" />
            <div>
              <h2 className="text-lg font-semibold">What-If Operational Simulator</h2>
              <p className="text-xs text-slate-500">
                Test hypothetical changes and estimate impact on output, OEE, downtime, energy, and operating cost.
              </p>
            </div>
          </div>
          <DemoBadge label="ESTIMATED RESULTS — NOT ACTUAL" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            {[
              { key: "demandChangePct", label: "Demand Change (%)", min: -40, max: 60, suffix: "%" },
              { key: "capacityReductionPct", label: "Capacity Reduction (%)", min: 0, max: 50, suffix: "%" },
              { key: "additionalDowntimeHours", label: "Additional Machine Downtime (hrs)", min: 0, max: 40, suffix: " hrs" },
              { key: "maintenanceDelayDays", label: "Maintenance Delay (days)", min: 0, max: 14, suffix: " days" },
              { key: "energyIncreasePct", label: "Energy Consumption Change (%)", min: -10, max: 50, suffix: "%" },
            ].map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <label htmlFor={`wif-${s.key}`}>{s.label}</label>
                  <span className="font-mono text-[#2563EB]">
                    {inputs[s.key as keyof typeof inputs]}{s.suffix}
                  </span>
                </div>
                <input
                  id={`wif-${s.key}`}
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={inputs[s.key as keyof typeof inputs]}
                  onChange={(e) =>
                    setInputs({ ...inputs, [s.key]: Number(e.target.value) })
                  }
                  className="w-full accent-[#2563EB]"
                />
              </div>
            ))}

            <button
              type="button"
              disabled={runningSim}
              onClick={runScenario}
              className="w-full bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
            >
              {runningSim ? "Calculating..." : "Calculate Scenario Impact"}
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {whatIf && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      label: "Production Output",
                      base: `${formatNumber(whatIf.baseline.productionUnits)} units`,
                      proj: `${formatNumber(whatIf.projected.productionUnits)} units`,
                      delta: `${whatIf.delta.productionUnits >= 0 ? "+" : ""}${formatNumber(whatIf.delta.productionUnits)}`,
                    },
                    {
                      label: "Estimated OEE",
                      base: `${whatIf.baseline.oeePct}%`,
                      proj: `${whatIf.projected.oeePct}%`,
                      delta: `${whatIf.delta.oeePct >= 0 ? "+" : ""}${whatIf.delta.oeePct} pts`,
                    },
                    {
                      label: "Downtime Hours",
                      base: `${whatIf.baseline.downtimeHours} hrs`,
                      proj: `${whatIf.projected.downtimeHours} hrs`,
                      delta: `${whatIf.delta.downtimeHours >= 0 ? "+" : ""}${whatIf.delta.downtimeHours} hrs`,
                    },
                    {
                      label: "Operational Cost",
                      base: formatCurrencyINR(whatIf.baseline.operationalCostInr),
                      proj: formatCurrencyINR(whatIf.projected.operationalCostInr),
                      delta: `${whatIf.delta.operationalCostInr >= 0 ? "+" : ""}${formatCurrencyINR(whatIf.delta.operationalCostInr)}`,
                    },
                  ].map((card) => (
                    <div key={card.label} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                      <div className="text-[11px] uppercase text-slate-500 font-medium">{card.label}</div>
                      <div className="flex items-baseline justify-between mt-1.5">
                        <span className="text-lg font-mono font-bold text-[#0B1220] dark:text-white">{card.proj}</span>
                        <span className="text-xs font-mono font-semibold text-[#2563EB]">{card.delta}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Baseline: {card.base}</div>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-lg bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900 space-y-1.5">
                  <div className="text-xs font-semibold text-[#0B1220] dark:text-white">Scenario Insights</div>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 list-disc list-inside">
                    {whatIf.insights.map((ins) => <li key={ins}>{ins}</li>)}
                  </ul>
                  <p className="text-[11px] text-slate-500 pt-1">{whatIf.disclaimer}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
