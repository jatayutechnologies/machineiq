"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, CreditCard, Loader2, ShieldAlert, Users } from "lucide-react";
import { KpiCard, PageHeader } from "@/components/ui/DataUI";
import { formatDateTime } from "@/lib/utils";

interface AdminPayload {
  organisations: { id: string; name: string; industry: string; plan_code: string; machine_count: number; member_count: number }[];
  users: { id: string; email: string; full_name: string; organisation_name: string; role_code: string }[];
  subscriptions: { id: string; status: string; mode: string }[];
  systemLogs: { id: string; action: string; user_email?: string; created_at: string }[];
  demoRequests: { id: string; company_name: string; full_name: string; work_email: string; industry: string; created_at: string }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminPayload | null>(null);

  useEffect(() => {
    fetch("/api/admin")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading platform metrics...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Super Admin Console"
        subtitle="Cross-tenant SaaS governance, subscription monitoring, demo inquiries, and platform audit logs."
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <KpiCard label="Tenant Organisations" value={data.organisations.length} icon={<Building2 className="w-4 h-4" />} />
        <KpiCard label="Registered Users" value={data.users.length} icon={<Users className="w-4 h-4" />} />
        <KpiCard label="Active Subscriptions" value={data.subscriptions.filter((s) => s.status === "active").length} subtext="demo_test billing mode" icon={<CreditCard className="w-4 h-4" />} />
        <KpiCard label="Demo Inquiries" value={data.demoRequests.length} tone="accent" icon={<ShieldAlert className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Tenant Organisations</h2>
            <Link href="/admin/organisations" className="text-xs text-[#2563EB] hover:underline">Manage →</Link>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Organisation</th>
                <th className="px-4 py-2.5 text-left">Plan</th>
                <th className="px-4 py-2.5 text-right">Machines</th>
                <th className="px-4 py-2.5 text-right">Users</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.organisations.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{o.name}</div>
                    <div className="text-xs text-slate-500">{o.industry}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs font-mono uppercase">{o.plan_code}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">{o.machine_count}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">{o.member_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent System Logs</h2>
            <Link href="/admin/system-logs" className="text-xs text-[#2563EB] hover:underline">View All →</Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
            {data.systemLogs.slice(0, 12).map((l) => (
              <div key={l.id} className="px-5 py-2.5 text-xs flex justify-between gap-2">
                <div>
                  <div className="font-mono font-semibold">{l.action}</div>
                  <div className="text-slate-500">{l.user_email ?? "system"}</div>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">{formatDateTime(l.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {data.demoRequests.length > 0 && (
        <div className="miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Inbound Demo Requests</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Company</th>
                <th className="px-4 py-2.5 text-left">Contact</th>
                <th className="px-4 py-2.5 text-left">Industry</th>
                <th className="px-4 py-2.5 text-left">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.demoRequests.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-medium">{r.company_name}</td>
                  <td className="px-4 py-2.5 text-xs">{r.full_name} ({r.work_email})</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{r.industry}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
