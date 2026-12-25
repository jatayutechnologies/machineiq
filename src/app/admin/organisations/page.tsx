"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";
import { formatDate } from "@/lib/utils";

export default function AdminOrganisationsPage() {
  const [orgs, setOrgs] = useState<{ id: string; name: string; industry: string; city?: string; plan_code: string; subscription_status: string; machine_count: number; member_count: number; created_at: string }[] | null>(null);

  useEffect(() => {
    fetch("/api/admin").then((r) => r.json()).then((d) => setOrgs(d.organisations ?? []));
  }, []);

  if (!orgs) return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading organisations...</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="All Tenant Organisations" subtitle="Strictly isolated multi-tenant workspaces across MachineIQ." />
      <div className="miq-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Organisation</th>
              <th className="px-4 py-3 text-left">City</th>
              <th className="px-4 py-3 text-left">Plan</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Machines</th>
              <th className="px-4 py-3 text-right">Users</th>
              <th className="px-4 py-3 text-left">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {orgs.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{o.name}</div>
                  <div className="text-xs text-slate-500">{o.industry}</div>
                </td>
                <td className="px-4 py-3 text-xs">{o.city ?? "—"}</td>
                <td className="px-4 py-3 font-mono text-xs uppercase">{o.plan_code}</td>
                <td className="px-4 py-3 text-xs capitalize">{o.subscription_status}</td>
                <td className="px-4 py-3 text-right font-mono text-xs">{o.machine_count}</td>
                <td className="px-4 py-3 text-right font-mono text-xs">{o.member_count}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{formatDate(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
