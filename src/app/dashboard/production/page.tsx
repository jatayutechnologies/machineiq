"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import type { ProductionOrderStatus } from "@/lib/types";

interface OrderRow {
  id: string;
  order_number: string;
  product_name: string;
  product_sku: string;
  department_id: string;
  shift_name: string;
  target_quantity: number;
  actual_quantity: number;
  rejected_quantity: number;
  priority: string;
  status: ProductionOrderStatus;
  is_demo_data: boolean;
}

export default function ProductionPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [logs, setLogs] = useState<{ id: string; operator_name: string; shift_name: string; units_produced: number; units_rejected: number; downtime_minutes: number; downtime_reason?: string; logged_at: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [lines, setLines] = useState<{ id: string; name: string }[]>([]);
  const [machines, setMachines] = useState<{ id: string; machine_code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [logModalOrder, setLogModalOrder] = useState<OrderRow | null>(null);
  const [logUnits, setLogUnits] = useState(40);
  const [logRejected, setLogRejected] = useState(1);
  const [logDowntime, setLogDowntime] = useState(0);
  const [logReason, setLogReason] = useState("");

  const [form, setForm] = useState({
    product_name: "",
    product_sku: "",
    department_id: "",
    production_line_id: "",
    machine_id: "",
    shift_name: "Shift A (06:00-14:00)",
    target_quantity: 500,
    priority: "medium",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/production");
    const data = await res.json();
    setOrders(data.orders ?? []);
    setLogs(data.logs ?? []);
    setDepartments(data.departments ?? []);
    setLines(data.lines ?? []);
    setMachines(data.machines ?? []);
    setForm((p) => ({
      ...p,
      department_id: p.department_id || data.departments?.[0]?.id || "",
      production_line_id: p.production_line_id || data.lines?.[0]?.id || "",
      machine_id: p.machine_id || data.machines?.[0]?.id || "",
    }));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createOrder(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/production", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm((p) => ({ ...p, product_name: "", product_sku: "" }));
      await load();
    }
  }

  async function submitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!logModalOrder) return;
    const res = await fetch("/api/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: logModalOrder.id,
        log_units: Number(logUnits),
        log_rejected: Number(logRejected),
        downtime_minutes: Number(logDowntime),
        downtime_reason: logReason || undefined,
      }),
    });
    if (res.ok) {
      setLogModalOrder(null);
      setLogReason("");
      await load();
    }
  }

  const totalTarget = orders.reduce((s, o) => s + o.target_quantity, 0);
  const totalActual = orders.reduce((s, o) => s + o.actual_quantity, 0);
  const totalRej = orders.reduce((s, o) => s + o.rejected_quantity, 0);
  const efficiency = totalTarget > 0 ? ((totalActual / totalTarget) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Production Management"
        subtitle="Plan shift orders, track targets vs. actuals, and log operator output and downtime."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" /> Create Production Order
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Active Orders" value={orders.filter((o) => o.status === "in_progress").length} subtext={`${orders.length} total orders`} />
        <KpiCard label="Target Output" value={formatNumber(totalTarget)} />
        <KpiCard label="Actual Produced" value={formatNumber(totalActual)} subtext={`${efficiency}% plan completion`} tone="accent" />
        <KpiCard label="Total Rejected" value={formatNumber(totalRej)} tone={totalRej > 40 ? "warning" : "default"} />
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold">Production Orders &amp; Progress</h2>
          <DemoBadge />
        </div>
        {loading ? (
          <div className="p-10 flex justify-center text-slate-500 gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Order</th>
                  <th className="px-4 py-3 text-left font-medium">Product</th>
                  <th className="px-4 py-3 text-left font-medium">Shift</th>
                  <th className="px-4 py-3 text-left font-medium">Progress</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {orders.map((o) => {
                  const pct = o.target_quantity > 0 ? Math.min(100, Math.round((o.actual_quantity / o.target_quantity) * 100)) : 0;
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{o.order_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0B1220] dark:text-white">{o.product_name}</div>
                        <div className="text-xs font-mono text-slate-500">{o.product_sku}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{o.shift_name}</td>
                      <td className="px-4 py-3 min-w-[160px]">
                        <div className="flex justify-between text-xs font-mono mb-1">
                          <span>{o.actual_quantity}/{o.target_quantity}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className={cn("h-full rounded-full", pct >= 100 ? "bg-[#16A34A]" : "bg-[#2563EB]")} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] font-medium capitalize px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                          {o.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setLogModalOrder(o)}
                          className="text-xs font-medium text-[#2563EB] hover:underline"
                        >
                          Log Output
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Recent Shift Production Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Logged</th>
                <th className="px-4 py-2.5 text-left font-medium">Operator</th>
                <th className="px-4 py-2.5 text-left font-medium">Shift</th>
                <th className="px-4 py-2.5 text-right font-medium">Units</th>
                <th className="px-4 py-2.5 text-right font-medium">Rejected</th>
                <th className="px-4 py-2.5 text-left font-medium">Downtime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{formatDateTime(l.logged_at)}</td>
                  <td className="px-4 py-2.5 text-xs font-medium">{l.operator_name}</td>
                  <td className="px-4 py-2.5 text-xs">{l.shift_name}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">{l.units_produced}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-amber-700 dark:text-amber-400">{l.units_rejected}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{l.downtime_minutes}m {l.downtime_reason ? `— ${l.downtime_reason}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Production Order</h2>
              <button type="button" onClick={() => setShowCreate(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={createOrder} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Product Name *</label>
                  <input required value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">SKU *</label>
                  <input required value={form.product_sku} onChange={(e) => setForm({ ...form, product_sku: e.target.value })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Department</label>
                  <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="miq-input">
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Production Line</label>
                  <select value={form.production_line_id} onChange={(e) => setForm({ ...form, production_line_id: e.target.value })} className="miq-input">
                    {lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Machine</label>
                  <select value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })} className="miq-input">
                    {machines.map((m) => <option key={m.id} value={m.id}>{m.machine_code} — {m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Shift</label>
                  <select value={form.shift_name} onChange={(e) => setForm({ ...form, shift_name: e.target.value })} className="miq-input">
                    <option>Shift A (06:00-14:00)</option>
                    <option>Shift B (14:00-22:00)</option>
                    <option>Shift C (22:00-06:00)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Target Qty *</label>
                  <input type="number" min={1} required value={form.target_quantity} onChange={(e) => setForm({ ...form, target_quantity: Number(e.target.value) })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="miq-input">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] text-white font-medium rounded-lg">Create Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Output Modal */}
      {logModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Log Shift Output · {logModalOrder.order_number}</h2>
              <button type="button" onClick={() => setLogModalOrder(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={submitLog} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Units Produced *</label>
                <input type="number" min={1} required value={logUnits} onChange={(e) => setLogUnits(Number(e.target.value))} className="miq-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Units Rejected</label>
                  <input type="number" min={0} value={logRejected} onChange={(e) => setLogRejected(Number(e.target.value))} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Downtime (min)</label>
                  <input type="number" min={0} value={logDowntime} onChange={(e) => setLogDowntime(Number(e.target.value))} className="miq-input" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Downtime Reason</label>
                <input value={logReason} onChange={(e) => setLogReason(e.target.value)} placeholder="e.g. Tool change, material wait" className="miq-input" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLogModalOrder(null)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] text-white font-medium rounded-lg">Save Log</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
