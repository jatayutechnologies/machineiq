"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/ui/DataUI";
import { MACHINE_STATUS_META, cn } from "@/lib/utils";
import type { MachineStatus } from "@/lib/types";

interface MachineRow {
  id: string;
  machine_code: string;
  name: string;
  manufacturer: string;
  model_number: string;
  serial_number: string;
  status: MachineStatus;
  health_score: number;
  department_id: string;
  department_name: string;
  line_name: string;
  category_name: string;
  is_demo_data: boolean;
  latest_reading: { temperature_c: number; vibration_mm_s: number; machine_load_pct: number } | null;
}

export default function MachinesPage() {
  const [machines, setMachines] = useState<MachineRow[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [lines, setLines] = useState<{ id: string; name: string; department_id: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    machine_code: "",
    name: "",
    manufacturer: "",
    model_number: "",
    serial_number: "",
    department_id: "",
    production_line_id: "",
    category_id: "",
    ideal_cycle_time_sec: 30,
    rated_power_kw: 18,
  });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/machines");
    const data = await res.json();
    setMachines(data.machines ?? []);
    setDepartments(data.departments ?? []);
    setLines(data.lines ?? []);
    setCategories(data.categories ?? []);
    setForm((prev) => ({
      ...prev,
      department_id: prev.department_id || data.departments?.[0]?.id || "",
      production_line_id: prev.production_line_id || data.lines?.[0]?.id || "",
      category_id: prev.category_id || data.categories?.[0]?.id || "",
    }));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/machines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to register machine.");
      return;
    }
    setShowModal(false);
    setForm((f) => ({
      ...f,
      machine_code: "",
      name: "",
      manufacturer: "",
      model_number: "",
      serial_number: "",
    }));
    await load();
  }

  async function handleDelete(id: string, code: string) {
    if (!confirm(`Delete machine ${code} from your organisation registry?`)) return;
    const res = await fetch(`/api/machines/${id}`, { method: "DELETE" });
    if (res.ok) await load();
  }

  const filtered = machines.filter((m) => {
    const matchesQ =
      !query ||
      `${m.machine_code} ${m.name} ${m.manufacturer} ${m.department_name}`
        .toLowerCase()
        .includes(query.toLowerCase());
    const matchesS = !statusFilter || m.status === statusFilter;
    return matchesQ && matchesS;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Machine & Asset Registry"
        subtitle="Manage equipment lifecycle, specifications, status tracking, and telemetry history."
        actions={
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Machine
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="miq-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Machine ID, name, manufacturer, or department..."
            className="miq-input !pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="miq-input sm:!w-48"
        >
          <option value="">All Statuses</option>
          <option value="operational">Operational</option>
          <option value="idle">Idle</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
          <option value="maintenance">Maintenance</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      {/* Data Table */}
      <div className="miq-card overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading assets...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Machine ID</th>
                  <th className="px-4 py-3 text-left font-medium">Asset Name</th>
                  <th className="px-4 py-3 text-left font-medium">Department / Line</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Health</th>
                  <th className="px-4 py-3 text-right font-medium">Latest Temp</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((m) => {
                  const meta = MACHINE_STATUS_META[m.status];
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#2563EB]">
                        <Link href={`/dashboard/machines/${m.id}`} className="hover:underline">
                          {m.machine_code}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/dashboard/machines/${m.id}`} className="font-medium text-[#0B1220] dark:text-white hover:text-[#2563EB]">
                            {m.name}
                          </Link>
                          {m.is_demo_data && <DemoBadge label="DEMO" />}
                        </div>
                        <div className="text-xs text-slate-500">
                          {m.manufacturer} · {m.model_number}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-slate-700 dark:text-slate-200">{m.department_name}</div>
                        <div className="text-slate-500">{m.line_name}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border", meta.badgeClass)}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", meta.dotClass)} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                        {m.health_score.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {m.latest_reading ? `${m.latest_reading.temperature_c.toFixed(1)}°C` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/dashboard/machines/${m.id}`}
                            className="text-xs font-medium text-[#2563EB] hover:underline"
                          >
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(m.id, m.machine_code)}
                            aria-label={`Delete ${m.machine_code}`}
                            className="p-1.5 rounded text-slate-400 hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                      No matching machines found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Machine Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0B1220] dark:text-white">
                Register New Machine
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Machine ID *</label>
                  <input required placeholder="e.g. VMC-03" value={form.machine_code} onChange={(e) => setForm({ ...form, machine_code: e.target.value })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Machine Name *</label>
                  <input required placeholder="e.g. Haas VF-2SS Mill" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Manufacturer *</label>
                  <input required placeholder="Haas" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Model # *</label>
                  <input required placeholder="VF-2SS" value={form.model_number} onChange={(e) => setForm({ ...form, model_number: e.target.value })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Serial # *</label>
                  <input required placeholder="SN-2026-001" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} className="miq-input" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="miq-input">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Ideal Cycle Time (sec)</label>
                  <input type="number" min={1} value={form.ideal_cycle_time_sec} onChange={(e) => setForm({ ...form, ideal_cycle_time_sec: Number(e.target.value) })} className="miq-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Rated Power (kW)</label>
                  <input type="number" min={1} step={0.5} value={form.rated_power_kw} onChange={(e) => setForm({ ...form, rated_power_kw: Number(e.target.value) })} className="miq-input" />
                </div>
              </div>

              {error && <p className="text-xs text-[#DC2626]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] hover:bg-blue-700 text-white font-medium rounded-lg">
                  Save Machine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
