"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/ui/DataUI";
import { formatDateTime } from "@/lib/utils";

interface OrgPayload {
  organisation: { name: string; industry: string; city?: string; state?: string; country: string; contact_email?: string; registration_number?: string };
  departments: { id: string; code: string; name: string; target_oee: number; energy_budget_kwh: number }[];
  integrations: { id: string; name: string; protocol: string; status: string; endpoint_url?: string; notes?: string }[];
  auditLogs: { id: string; action: string; user_email?: string; entity_type: string; created_at: string }[];
}

export default function OrganisationPage() {
  const [data, setData] = useState<OrgPayload | null>(null);
  const [deptForm, setDeptForm] = useState({ code: "", name: "", target_oee: 85, energy_budget_kwh: 10000 });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/organisation");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addDepartment(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/organisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_department", ...deptForm }),
    });
    if (!res.ok) {
      const d = await res.json();
      setMsg(d.error || "Unable to add department.");
      return;
    }
    setDeptForm({ code: "", name: "", target_oee: 85, energy_budget_kwh: 10000 });
    setMsg("Department created.");
    await load();
  }

  if (!data) {
    return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading organisation...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organisation & Integrations"
        subtitle={`${data.organisation.name} · ${data.organisation.industry}`}
        actions={<DemoBadge label="MULTI-TENANT ISOLATED" />}
      />

      {msg && <div className="text-xs px-4 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-200">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 miq-card p-6 space-y-4">
          <h2 className="text-base font-semibold">Organisation Profile</h2>
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Name</dt><dd className="font-medium">{data.organisation.name}</dd></div>
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Reg. No.</dt><dd className="font-mono text-xs">{data.organisation.registration_number || "—"}</dd></div>
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Location</dt><dd>{[data.organisation.city, data.organisation.state, data.organisation.country].filter(Boolean).join(", ")}</dd></div>
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-mono text-xs">{data.organisation.contact_email || "—"}</dd></div>
          </dl>

          <form onSubmit={addDepartment} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">Add Department</h3>
            <div className="grid grid-cols-3 gap-2">
              <input required placeholder="Code (e.g. QA)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="miq-input" />
              <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="miq-input col-span-2" />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 rounded-lg">
              <Plus className="w-3.5 h-3.5" /> Add Department
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="miq-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold">Departments ({data.departments.length})</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Code</th>
                  <th className="px-4 py-2.5 text-left font-medium">Name</th>
                  <th className="px-4 py-2.5 text-right font-medium">Target OEE</th>
                  <th className="px-4 py-2.5 text-right font-medium">Energy Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.departments.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#2563EB]">{d.code}</td>
                    <td className="px-4 py-2.5 font-medium">{d.name}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">{d.target_oee}%</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">{d.energy_budget_kwh} kWh</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="miq-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold">Industrial Data Integration Management</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Planned protocols are shown transparently as pending configuration until validated with live gateways.
              </p>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.integrations.map((int) => (
                <div key={int.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium">{int.name}</div>
                    <div className="text-xs text-slate-500">{int.notes}</div>
                  </div>
                  <span className={`shrink-0 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                    int.status === "active_demo"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                      : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                  }`}>
                    {int.status.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Organisation Activity &amp; Audit Log</h2>
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 uppercase text-slate-500 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Action</th>
                <th className="px-4 py-2 text-left font-medium">Actor</th>
                <th className="px-4 py-2 text-left font-medium">Entity</th>
                <th className="px-4 py-2 text-left font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
              {data.auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 font-semibold">{l.action}</td>
                  <td className="px-4 py-2 text-slate-500">{l.user_email ?? "system"}</td>
                  <td className="px-4 py-2 text-slate-500">{l.entity_type}</td>
                  <td className="px-4 py-2 text-slate-500">{formatDateTime(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
