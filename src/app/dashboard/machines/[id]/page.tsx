"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import {
  MACHINE_STATUS_META,
  WORK_ORDER_STATUS_META,
  cn,
  formatCurrencyINR,
  formatDate,
} from "@/lib/utils";
import type { MachineStatus, WorkOrderStatus } from "@/lib/types";

interface MachineDetailData {
  machine: {
    id: string;
    machine_code: string;
    name: string;
    manufacturer: string;
    model_number: string;
    serial_number: string;
    status: MachineStatus;
    health_score: number;
    ideal_cycle_time_sec: number;
    rated_power_kw: number;
    purchase_date?: string;
    installation_date?: string;
    specifications: Record<string, string | number | boolean>;
  };
  department: { name: string } | null;
  line: { name: string } | null;
  category: { name: string } | null;
  readings: {
    id: string;
    recorded_at: string;
    temperature_c: number;
    vibration_mm_s: number;
    machine_load_pct: number;
    energy_kwh: number;
    production_output: number;
  }[];
  workOrders: {
    id: string;
    work_order_number: string;
    title: string;
    status: WorkOrderStatus;
    scheduled_date: string;
    estimated_cost_inr: number;
  }[];
  prediction: {
    health_score: number;
    failure_risk_pct: number;
    estimated_rul_hours: number;
    priority: string;
    recommendation: string;
    explanation: string;
  } | null;
  oee: {
    availability_pct: number;
    performance_pct: number;
    quality_pct: number;
    oee_pct: number;
  };
}

export default function MachineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<MachineDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusSaving, setStatusSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/machines/${id}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(status: MachineStatus) {
    setStatusSaving(true);
    await fetch(`/api/machines/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
    setStatusSaving(false);
  }

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading machine telemetry...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="miq-card p-8 text-center space-y-3">
        <p className="text-sm text-slate-500">Machine record not found or inaccessible under your organisation.</p>
        <Link href="/dashboard/machines" className="text-sm text-[#2563EB] hover:underline">
          ← Back to Machine Registry
        </Link>
      </div>
    );
  }

  const { machine, oee, prediction } = data;
  const meta = MACHINE_STATUS_META[machine.status];
  const chartRows = data.readings.map((r) => ({
    time: r.recorded_at.slice(11, 16),
    temp: r.temperature_c,
    vib: r.vibration_mm_s,
    load: r.machine_load_pct,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/machines" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB] mb-3">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Machines
        </Link>
        <PageHeader
          title={`${machine.machine_code} — ${machine.name}`}
          subtitle={`${machine.manufacturer} ${machine.model_number} · S/N ${machine.serial_number} · ${data.department?.name ?? "—"} / ${data.line?.name ?? "—"}`}
          actions={
            <>
              <DemoBadge />
              <select
                aria-label="Update machine status"
                disabled={statusSaving}
                value={machine.status}
                onChange={(e) => updateStatus(e.target.value as MachineStatus)}
                className="miq-input !w-auto text-xs py-1.5"
              >
                <option value="operational">Operational</option>
                <option value="idle">Idle</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
                <option value="maintenance">Maintenance</option>
                <option value="offline">Offline</option>
              </select>
              <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border", meta.badgeClass)}>
                <span className={cn("w-1.5 h-1.5 rounded-full", meta.dotClass)} />
                {meta.label}
              </span>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Asset Health Score" value={`${machine.health_score.toFixed(1)}%`} tone={machine.health_score < 60 ? "danger" : machine.health_score < 80 ? "warning" : "success"} />
        <KpiCard label="Machine OEE" value={`${oee.oee_pct.toFixed(1)}%`} subtext={`A ${oee.availability_pct}% · P ${oee.performance_pct}% · Q ${oee.quality_pct}%`} tone="accent" />
        <KpiCard label="Failure Risk (Rule v1)" value={prediction ? `${prediction.failure_risk_pct}%` : "—"} subtext={prediction ? `Est. RUL ~${prediction.estimated_rul_hours} hrs` : "Insufficient readings"} tone={prediction && prediction.failure_risk_pct >= 65 ? "danger" : "default"} />
        <KpiCard label="Rated Power" value={`${machine.rated_power_kw} kW`} subtext={`Ideal cycle: ${machine.ideal_cycle_time_sec}s`} />
      </div>

      {prediction && (
        <div className="miq-card p-5 border-l-4 border-l-[#2563EB] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0B1220] dark:text-white">
              Predictive Maintenance Assessment ({prediction.priority.toUpperCase()} Priority)
            </h2>
            <DemoBadge label="RULE-BASED · SIMULATED INPUT" />
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">{prediction.recommendation}</p>
          <p className="text-xs text-slate-500">{prediction.explanation}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="miq-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#0B1220] dark:text-white">Temperature History (°C)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                <Line type="monotone" dataKey="temp" name="Temp (°C)" stroke="#DC2626" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="miq-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#0B1220] dark:text-white">Vibration (mm/s) &amp; Load (%)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                <Line type="monotone" dataKey="vib" name="Vibration (mm/s)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="load" name="Load (%)" stroke="#2563EB" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 miq-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#0B1220] dark:text-white">Machine Specifications</h2>
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Category</dt><dd className="font-medium">{data.category?.name ?? "—"}</dd></div>
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Purchase Date</dt><dd className="font-mono text-xs">{formatDate(machine.purchase_date)}</dd></div>
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Installation Date</dt><dd className="font-mono text-xs">{formatDate(machine.installation_date)}</dd></div>
            {Object.entries(machine.specifications).map(([k, v]) => (
              <div key={k} className="py-2 flex justify-between">
                <dt className="text-slate-500 capitalize">{k.replace(/_/g, " ")}</dt>
                <dd className="font-mono text-xs">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7 miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-[#0B1220] dark:text-white">Maintenance Work Order History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">WO #</th>
                  <th className="px-4 py-2.5 text-left font-medium">Title</th>
                  <th className="px-4 py-2.5 text-left font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.workOrders.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-500">No work orders recorded.</td></tr>
                ) : (
                  data.workOrders.map((wo) => (
                    <tr key={wo.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{wo.work_order_number}</td>
                      <td className="px-4 py-2.5">{wo.title}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn("text-[11px] font-medium px-2 py-0.5 rounded-full border", WORK_ORDER_STATUS_META[wo.status].badgeClass)}>
                          {WORK_ORDER_STATUS_META[wo.status].label}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs">{formatCurrencyINR(wo.estimated_cost_inr)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
