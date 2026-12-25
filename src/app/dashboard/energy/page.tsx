"use client";

import { useEffect, useState } from "react";
import { Loader2, Zap } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import { formatCurrencyINR, formatNumber } from "@/lib/utils";

interface EnergyData {
  tariff_inr_per_kwh: number;
  total_kwh: number;
  total_cost_inr: number;
  abnormal_count: number;
  byDepartment: { department_id: string; department_name: string; energy_kwh: number; budget_kwh: number; cost_inr: number; abnormal_count: number }[];
  byMachine: { machine_id: string; machine_code: string; machine_name: string; rated_power_kw: number; energy_kwh: number; peak_kw: number; avg_power_factor: number; cost_inr: number; has_anomaly: boolean }[];
  trend: { label: string; energy_kwh: number; peak_demand_kw: number; is_abnormal: boolean }[];
}

export default function EnergyPage() {
  const [data, setData] = useState<EnergyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/energy")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading energy intelligence...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Energy Intelligence"
        subtitle={`Department & machine-wise power consumption, power factor tracking, and abnormal draw detection (Tariff: ₹${data.tariff_inr_per_kwh}/kWh).`}
        actions={<DemoBadge label="SYNTHETIC METERING DATA" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Consumption" value={`${formatNumber(data.total_kwh, 1)} kWh`} icon={<Zap className="w-4 h-4" />} tone="accent" />
        <KpiCard label="Estimated Energy Cost" value={formatCurrencyINR(data.total_cost_inr)} subtext={`At ₹${data.tariff_inr_per_kwh}/kWh`} />
        <KpiCard label="Abnormal Draw Events" value={data.abnormal_count} tone={data.abnormal_count > 0 ? "danger" : "success"} subtext="Power factor / peak spikes" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="miq-card p-5 space-y-3">
          <h2 className="text-sm font-semibold">Consumption Trend (kWh)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                <Line type="monotone" dataKey="energy_kwh" name="Energy (kWh)" stroke="#2563EB" strokeWidth={2} />
                <Line type="monotone" dataKey="peak_demand_kw" name="Peak (kW)" stroke="#F59E0B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="miq-card p-5 space-y-3">
          <h2 className="text-sm font-semibold">Department Consumption (kWh)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="department_name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="energy_kwh" name="kWh Used" fill="#0B1220" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Machine-Wise Energy Efficiency</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Machine</th>
                <th className="px-4 py-3 text-right font-medium">Rated kW</th>
                <th className="px-4 py-3 text-right font-medium">Energy (kWh)</th>
                <th className="px-4 py-3 text-right font-medium">Peak kW</th>
                <th className="px-4 py-3 text-right font-medium">Avg PF</th>
                <th className="px-4 py-3 text-right font-medium">Est. Cost</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.byMachine.map((m) => (
                <tr key={m.machine_id}>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-[#2563EB] font-semibold mr-2">{m.machine_code}</span>
                    {m.machine_name}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{m.rated_power_kw}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{formatNumber(m.energy_kwh, 1)}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{m.peak_kw}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{m.avg_power_factor}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{formatCurrencyINR(m.cost_inr)}</td>
                  <td className="px-4 py-3">
                    {m.has_anomaly ? (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800">
                        Abnormal
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                        Nominal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
