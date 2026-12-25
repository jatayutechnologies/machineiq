"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Plus, RefreshCw, X } from "lucide-react";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import { WORK_ORDER_STATUS_META, cn, formatCurrencyINR } from "@/lib/utils";
import type { WorkOrderStatus } from "@/lib/types";

interface WorkOrder {
  id: string;
  work_order_number: string;
  machine_id: string;
  title: string;
  maintenance_type: string;
  priority: string;
  status: WorkOrderStatus;
  assigned_technician_name?: string;
  scheduled_date: string;
  estimated_cost_inr: number;
  actual_cost_inr: number;
}

interface PredictionRow {
  id: string;
  machine_id: string;
  health_score: number;
  failure_risk_pct: number;
  estimated_rul_hours: number;
  estimated_downtime_hours: number;
  priority: string;
  recommendation: string;
  explanation: string;
  anomalies: string[];
  machine: { machine_code: string; name: string } | null;
}

export default function MaintenancePage() {
  const [tab, setTab] = useState<"workorders" | "predictive">("workorders");
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [machines, setMachines] = useState<{ id: string; machine_code: string; name: string }[]>([]);
  const [predictions, setPredictions] = useState<PredictionRow[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    machine_id: "",
    title: "",
    maintenance_type: "preventive",
    priority: "medium",
    assigned_technician_name: "",
    scheduled_date: new Date().toISOString().split("T")[0]!,
    estimated_hours: 3,
    estimated_cost_inr: 6500,
    description: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [mRes, pRes] = await Promise.all([
      fetch("/api/maintenance"),
      fetch("/api/predictions"),
    ]);
    const mData = await mRes.json();
    const pData = await pRes.json();
    setWorkOrders(mData.workOrders ?? []);
    setMachines(mData.machines ?? []);
    setPredictions(pData.predictions ?? []);
    setDisclaimer(pData.modelInfo?.syntheticDataNotice ?? "");
    setForm((p) => ({ ...p, machine_id: p.machine_id || mData.machines?.[0]?.id || "" }));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createWO(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm((p) => ({ ...p, title: "", description: "" }));
      await load();
    }
  }

  async function advanceStatus(id: string, status: WorkOrderStatus) {
    await fetch("/api/maintenance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  }

  async function recomputePredictions() {
    await fetch("/api/predictions", { method: "POST" });
    await load();
  }

  const totalEstCost = workOrders.reduce((s, w) => s + w.estimated_cost_inr, 0);
  const highRiskCount = predictions.filter((p) => p.failure_risk_pct >= 50).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance & Predictive Intelligence"
        subtitle="Manage work orders, preventive schedules, technician assignments, and explainable failure risk scores."
        actions={
          <>
            <button
              type="button"
              onClick={recomputePredictions}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1829]"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Recompute Risk
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
            >
              <Plus className="w-4 h-4" /> New Work Order
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Open / Active WOs" value={workOrders.filter((w) => w.status !== "completed").length} />
        <KpiCard label="Overdue WOs" value={workOrders.filter((w) => w.status === "overdue").length} tone="danger" />
        <KpiCard label="High-Risk Assets" value={highRiskCount} subtext="Rule-based risk ≥ 50%" tone={highRiskCount > 0 ? "warning" : "success"} />
        <KpiCard label="Scheduled Cost Budget" value={formatCurrencyINR(totalEstCost)} />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("workorders")}
          className={cn(
            "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
            tab === "workorders" ? "border-[#2563EB] text-[#2563EB]" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          )}
        >
          Work Orders ({workOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("predictive")}
          className={cn(
            "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
            tab === "predictive" ? "border-[#2563EB] text-[#2563EB]" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          )}
        >
          Predictive Intelligence ({predictions.length})
        </button>
      </div>

      {loading ? (
        <div className="p-10 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
      ) : tab === "workorders" ? (
        <div className="miq-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">WO #</th>
                  <th className="px-4 py-3 text-left font-medium">Machine &amp; Task</th>
                  <th className="px-4 py-3 text-left font-medium">Type</th>
                  <th className="px-4 py-3 text-left font-medium">Technician</th>
                  <th className="px-4 py-3 text-left font-medium">Due Date</th>
                  <th className="px-4 py-3 text-right font-medium">Est. Cost</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {workOrders.map((wo) => {
                  const m = machines.find((x) => x.id === wo.machine_id);
                  return (
                    <tr key={wo.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{wo.work_order_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0B1220] dark:text-white">{wo.title}</div>
                        <div className="text-xs font-mono text-slate-500">{m?.machine_code} — {m?.name}</div>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize">{wo.maintenance_type}</td>
                      <td className="px-4 py-3 text-xs">{wo.assigned_technician_name || "Unassigned"}</td>
                      <td className="px-4 py-3 font-mono text-xs">{wo.scheduled_date}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs">{formatCurrencyINR(wo.estimated_cost_inr)}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Status for ${wo.work_order_number}`}
                          value={wo.status}
                          onChange={(e) => advanceStatus(wo.id, e.target.value as WorkOrderStatus)}
                          className={cn("text-[11px] font-medium px-2 py-1 rounded-md border", WORK_ORDER_STATUS_META[wo.status].badgeClass)}
                        >
                          <option value="open">Open</option>
                          <option value="assigned">Assigned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="overdue">Overdue</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Transparency Notice:</strong> {disclaimer} Active runtime scorer: <code className="font-mono">rule_based_v1</code>. Scikit-learn pipeline available at <code className="font-mono">ml/predictive_maintenance.py</code>.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {predictions.map((p) => (
              <div key={p.id} className="miq-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-xs text-[#2563EB] font-semibold">{p.machine?.machine_code}</div>
                    <div className="font-semibold text-[#0B1220] dark:text-white">{p.machine?.name}</div>
                  </div>
                  <DemoBadge label={`${p.priority.toUpperCase()} RISK`} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg">
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Health</div>
                    <div className="font-mono font-bold text-sm">{p.health_score}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Fail Risk</div>
                    <div className={cn("font-mono font-bold text-sm", p.failure_risk_pct >= 65 ? "text-[#DC2626]" : p.failure_risk_pct >= 40 ? "text-amber-600" : "text-[#16A34A]")}>
                      {p.failure_risk_pct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Est. RUL</div>
                    <div className="font-mono font-bold text-sm">{p.estimated_rul_hours}h</div>
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{p.recommendation}</p>
                <p className="text-[11px] text-slate-500">{p.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Maintenance Work Order</h2>
              <button type="button" onClick={() => setShowCreate(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={createWO} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Machine *</label>
                <select value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })} className="miq-input">
                  {machines.map((m) => <option key={m.id} value={m.id}>{m.machine_code} — {m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="miq-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Type</label>
                  <select value={form.maintenance_type} onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })} className="miq-input">
                    <option value="preventive">Preventive</option>
                    <option value="corrective">Corrective</option>
                    <option value="predictive">Predictive</option>
                    <option value="inspection">Inspection</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="miq-input">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Technician</label>
                  <input value={form.assigned_technician_name} onChange={(e) => setForm({ ...form, assigned_technician_name: e.target.value })} placeholder="e.g. Vikram Nair" className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Scheduled Date *</label>
                  <input type="date" required value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Est. Hours</label>
                  <input type="number" step={0.5} min={0.5} value={form.estimated_hours} onChange={(e) => setForm({ ...form, estimated_hours: Number(e.target.value) })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Est. Cost (INR)</label>
                  <input type="number" min={0} value={form.estimated_cost_inr} onChange={(e) => setForm({ ...form, estimated_cost_inr: Number(e.target.value) })} className="miq-input" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] text-white font-medium rounded-lg">Create WO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
