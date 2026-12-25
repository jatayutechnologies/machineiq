"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";
import { ROLE_LABELS, formatDate } from "@/lib/utils";
import type { RoleCode } from "@/lib/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<{ id: string; full_name: string; email: string; organisation_name: string; role_code: RoleCode; created_at: string }[] | null>(null);

  useEffect(() => {
    fetch("/api/admin").then((r) => r.json()).then((d) => setUsers(d.users ?? []));
  }, []);

  if (!users) return <div className="py-20 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading users...</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="All Platform Users" subtitle="Directory of user profiles across every registered tenant." />
      <div className="miq-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Organisation</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{u.full_name}</div>
                  <div className="font-mono text-xs text-slate-500">{u.email}</div>
                </td>
                <td className="px-4 py-3 text-xs">{u.organisation_name}</td>
                <td className="px-4 py-3 text-xs font-medium">{ROLE_LABELS[u.role_code]}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{formatDate(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
