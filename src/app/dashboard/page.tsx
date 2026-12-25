"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Clock,
  Cpu,
  Gauge,
  Layers,
  Loader2,
  RefreshCw,
  Wrench,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import {
  MACHINE_STATUS_META,
  cn,
  formatCurrencyINR,
  formatDateTime,
  formatNumber,
} from "@/lib/utils";
import type { MachineStatus } from "@/lib/types";

interface DashboardPayload {
  organisation: { name: string; industry: string; is_demo: boolean; settings: { oee_target: number } };
  kpis: {
    totalMachines: number;
    activeMachines: number;
    idleMachines: number;
    maintenanceMachines: number;
    totalProduction: number;
    totalTarget: number;
    productionEfficiency: number;
    oee: {
      availability_pct: number;
      performance_pct: number;
      quality_pct: number;
      oee_pct: number;
    };
    totalDowntimeHours: number;
    maintenanceAlerts: number;
    criticalAlerts: number;
    openWorkOrders: number;
    energyKwh: number;
    energyCostInr: number;
    rejectionRatePct: number;
  };
  productionTrend: { label: string; production: number; defects: number; energy: number; downtime: number }[];
  departmentStats: { departmentId: string; departmentName: string; code: string; productionActual: number; oeePct: number; energyKwh: number }[];
  departments: { id: string; name: string }[];
  machinePerformance: {
    machine: { id: string; machine_code: string; name: string; status: MachineStatus; health_score: number };
    departmentName: string;
    latestReading: { temperature_c: number; vibration_mm_s: number; machine_load_pct: number } | null;
    oee: { oee_pct: number };
    energyKwh: number;
  }[];
  auditLogs: { id: string; action: string; user_email?: string; entity_type: string; created_at: string }[];
}

export default function ExecutiveDashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [departmentId, setDepartmentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (dept: string) => {
    setLoading(true);
    setError("");
    try {
      const qs = dept ? `?departmentId=${encodeURIComponent(dept)}` : "";
      const res = await fetch(`/api/dashboard${qs}`);
      if (!res.ok) throw new Error("Failed to load dashboard analytics");
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(departmentId);
  }, [departmentId, load]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading operational intelligence...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="miq-card p-6 text-sm text-[#DC2626]">
        {error || "Unable to display dashboard."}
      </div>
    );
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Dashboard"
        subtitle={`${data.organisation.name} · ${data.organisation.industry}`}
        actions={
          <>
            <DemoBadge label="SYNTHETIC DEMO DATA" />
            <select
              aria-label="Filter by department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="miq-input !w-auto text-xs py-1.5"
            >
              <option value="">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => load(departmentId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1829] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
              Refresh
            </button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Overall Equipment Effectiveness"
          value={`${kpis.oee.oee_pct.toFixed(1)}%`}
          subtext={`A ${kpis.oee.availability_pct}% · P ${kpis.oee.performance_pct}% · Q ${kpis.oee.quality_pct}%`}
          tone={kpis.oee.oee_pct >= data.organisation.settings.oee_target ? "success" : "warning"}
          icon={<Gauge className="w-4 h-4" />}
        />
        <KpiCard
          label="Total Production"
          value={formatNumber(kpis.totalProduction)}
          subtext={`${kpis.productionEfficiency}% of ${formatNumber(kpis.totalTarget)} target`}
          tone="accent"
          icon={<Layers className="w-4 h-4" />}
        />
        <KpiCard
          label="Machine Fleet Status"
          value={`${kpis.activeMachines} / ${kpis.totalMachines}`}
          subtext={`${kpis.idleMachines} idle · ${kpis.maintenanceMachines} maint/critical`}
          icon={<Cpu className="w-4 h-4" />}
        />
        <KpiCard
          label="Active Alerts"
          value={kpis.maintenanceAlerts}
          subtext={`${kpis.criticalAlerts} critical · ${kpis.openWorkOrders} open WOs`}
          tone={kpis.criticalAlerts > 0 ? "danger" : "default"}
          icon={<AlertTriangle className="w-4 h-4" />}
        />
      </div>

      {/* Secondary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Total Downtime"
          value={`${kpis.totalDowntimeHours} hrs`}
          subtext="Aggregated from timestamped readings"
          tone={kpis.totalDowntimeHours > 12 ? "warning" : "default"}
          icon={<Clock className="w-4 h-4" />}
        />
        <KpiCard
          label="Energy Consumption"
          value={`${formatNumber(kpis.energyKwh, 1)} kWh`}
          subtext={`Est. cost ${formatCurrencyINR(kpis.energyCostInr)}`}
          icon={<Zap className="w-4 h-4" />}
        />
        <KpiCard
          label="Batch Rejection Rate"
          value={`${kpis.rejectionRatePct}%`}
          subtext="Across recorded quality inspections"
          tone={kpis.rejectionRatePct > 3 ? "danger" : "success"}
          icon={<Wrench className="w-4 h-4" />}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 miq-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0B1220] dark:text-white">
                Production Output Trend
              </h2>
              <p className="text-xs text-slate-500">
                Units produced vs. energy consumed across recent simulated intervals
              </p>
            </div>
            <Link href="/dashboard/simulation" className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" /> Run Simulation
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.productionTrend}>
                <defs>
                  <linearGradient id="prodFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="production"
                  name="Output (units)"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#prodFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 miq-card p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#0B1220] dark:text-white">
              Department OEE (%)
            </h2>
            <p className="text-xs text-slate-500">
              Average effectiveness by department
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departmentStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="oeePct" name="OEE %" fill="#0B1220" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Machine Performance Table + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0B1220] dark:text-white">
              Machine Performance Snapshot
            </h2>
            <Link href="/dashboard/machines" className="text-xs font-medium text-[#2563EB] hover:underline">
              View All Assets
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Machine</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Health</th>
                  <th className="px-4 py-3 text-right font-medium">Temp</th>
                  <th className="px-4 py-3 text-right font-medium">Vib</th>
                  <th className="px-4 py-3 text-right font-medium">OEE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.machinePerformance.map((mp) => {
                  const meta = MACHINE_STATUS_META[mp.machine.status];
                  return (
                    <tr key={mp.machine.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/machines/${mp.machine.id}`}
                          className="font-medium text-[#0B1220] dark:text-white hover:text-[#2563EB]"
                        >
                          <span className="font-mono text-xs text-slate-500 mr-2">{mp.machine.machine_code}</span>
                          {mp.machine.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border", meta.badgeClass)}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", meta.dotClass)} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {mp.machine.health_score.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {mp.latestReading ? `${mp.latestReading.temperature_c.toFixed(1)}°C` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {mp.latestReading ? `${mp.latestReading.vibration_mm_s.toFixed(2)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {mp.oee.oee_pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 miq-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-[#0B1220] dark:text-white">
              Recent Operational Activity
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 flex-1 overflow-y-auto max-h-[380px]">
            {data.auditLogs.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">No recent activities logged.</div>
            ) : (
              data.auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs space-y-1">
                  <div className="font-mono font-medium text-[#0B1220] dark:text-slate-200">
                    {log.action}
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="truncate">{log.user_email ?? "system"}</span>
                    <span className="shrink-0 ml-2">{formatDateTime(log.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
