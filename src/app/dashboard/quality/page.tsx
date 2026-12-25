"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { DemoBadge, KpiCard, PageHeader } from "@/components/ui/DataUI";
import { cn, formatDateTime } from "@/lib/utils";

interface Inspection {
  id: string;
  inspection_code: string;
  batch_number: string;
  product_name: string;
  inspector_name: string;
  sample_size: number;
  accepted_quantity: number;
  rejected_quantity: number;
  defect_category?: string;
  severity: string;
  status: "passed" | "conditional" | "failed";
  inspected_at: string;
}

export default function QualityPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [machines, setMachines] = useState<{ id: string; machine_code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    batch_number: "",
    product_name: "",
    department_id: "",
    machine_id: "",
    sample_size: 100,
    accepted_quantity: 98,
    rejected_quantity: 2,
    defect_category: "",
    severity: "minor",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/quality");
    const data = await res.json();
    setInspections(data.inspections ?? []);
    setDepartments(data.departments ?? []);
    setMachines(data.machines ?? []);
    setForm((p) => ({
      ...p,
      department_id: p.department_id || data.departments?.[0]?.id || "",
      machine_id: p.machine_id || data.machines?.[0]?.id || "",
    }));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/quality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowModal(false);
      setForm((p) => ({ ...p, batch_number: "", product_name: "", defect_category: "" }));
      await load();
    }
  }

  const totalSample = inspections.reduce((s, q) => s + q.sample_size, 0);
  const totalAccepted = inspections.reduce((s, q) => s + q.accepted_quantity, 0);
  const totalRejected = inspections.reduce((s, q) => s + q.rejected_quantity, 0);
  const rejRate = totalSample > 0 ? ((totalRejected / totalSample) * 100).toFixed(2) : "0.00";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quality Management"
        subtitle="Track batch inspections, defect categories, accepted vs. rejected counts, and rejection rates."
        actions={
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" /> Record Inspection
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Total Inspected" value={totalSample} />
        <KpiCard label="Accepted Units" value={totalAccepted} tone="success" />
        <KpiCard label="Rejected Units" value={totalRejected} tone={totalRejected > 15 ? "danger" : "warning"} />
        <KpiCard label="Rejection Rate" value={`${rejRate}%`} tone={Number(rejRate) > 3 ? "danger" : "success"} />
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold">Batch-Wise Quality Records</h2>
          <DemoBadge />
        </div>
        {loading ? (
          <div className="p-10 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Inspection</th>
                  <th className="px-4 py-3 text-left font-medium">Batch / Product</th>
                  <th className="px-4 py-3 text-left font-medium">Inspector</th>
                  <th className="px-4 py-3 text-right font-medium">Sample</th>
                  <th className="px-4 py-3 text-right font-medium">Accepted</th>
                  <th className="px-4 py-3 text-right font-medium">Rejected</th>
                  <th className="px-4 py-3 text-left font-medium">Defect</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {inspections.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold">{q.inspection_code}</div>
                      <div className="text-[11px] text-slate-500">{formatDateTime(q.inspected_at)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0B1220] dark:text-white">{q.product_name}</div>
                      <div className="font-mono text-xs text-slate-500">{q.batch_number}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{q.inspector_name}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{q.sample_size}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#16A34A]">{q.accepted_quantity}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#DC2626]">{q.rejected_quantity}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{q.defect_category || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "text-[11px] font-medium capitalize px-2 py-0.5 rounded-full border",
                          q.status === "passed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                            : q.status === "failed"
                            ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800"
                            : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800"
                        )}
                      >
                        {q.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Record Quality Inspection</h2>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Batch Number *</label>
                  <input required value={form.batch_number} onChange={(e) => setForm({ ...form, batch_number: e.target.value })} placeholder="B-EVH-402" className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Product *</label>
                  <input required value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Department</label>
                  <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="miq-input">
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Machine</label>
                  <select value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })} className="miq-input">
                    {machines.map((m) => <option key={m.id} value={m.id}>{m.machine_code}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Sample Size</label>
                  <input type="number" min={1} value={form.sample_size} onChange={(e) => setForm({ ...form, sample_size: Number(e.target.value) })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Accepted</label>
                  <input type="number" min={0} value={form.accepted_quantity} onChange={(e) => setForm({ ...form, accepted_quantity: Number(e.target.value) })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Rejected</label>
                  <input type="number" min={0} value={form.rejected_quantity} onChange={(e) => setForm({ ...form, rejected_quantity: Number(e.target.value) })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Defect Category</label>
                  <input value={form.defect_category} onChange={(e) => setForm({ ...form, defect_category: e.target.value })} placeholder="Surface finish / dimension" className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Severity</label>
                  <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="miq-input">
                    <option value="none">None</option>
                    <option value="minor">Minor</option>
                    <option value="major">Major</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] text-white font-medium rounded-lg">Save Inspection</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
