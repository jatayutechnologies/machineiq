"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";
import { formatDateTime } from "@/lib/utils";

export default function AdminSystemLogsPage() {
  const [logs, setLogs] = useState<{ id: string; action: string; user_email?: string; entity_type: string; entity_id?: string; details: Record<string, unknown>; created_at: string }[] | null>(null);

  useEffect(() => {
    fetch("/api/admin").then((r) => r.json()).then((d) => setLogs(d.systemLogs ?? []));
  }, []);

  if (!logs) return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading audit logs...</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="System Audit Logs" subtitle="Traceable authentication, simulation, asset, maintenance, and billing events." />
      <div className="miq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Timestamp</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Actor</th>
                <th className="px-4 py-3 text-left">Entity</th>
                <th className="px-4 py-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#2563EB]">{l.action}</td>
                  <td className="px-4 py-2.5">{l.user_email ?? "system"}</td>
                  <td className="px-4 py-2.5">{l.entity_type}</td>
                  <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">{JSON.stringify(l.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
