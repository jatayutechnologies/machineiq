"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";
import { ROLE_LABELS, formatDate } from "@/lib/utils";
import type { RoleCode } from "@/lib/types";

interface MemberRow {
  id: string;
  email: string;
  full_name: string;
  job_title: string;
  role_code: RoleCode;
  department_name: string;
  status: string;
  joined_at: string;
}

export default function UsersPage() {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState({ email: "", role_code: "operator" as RoleCode, department_id: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/organisation");
    const data = await res.json();
    setMembers(data.members ?? []);
    setDepartments(data.departments ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/organisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "invite_member", ...invite }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Unable to invite user (requires Owner/Admin role).");
      return;
    }
    setShowInvite(false);
    setInvite({ email: "", role_code: "operator", department_id: "" });
    setMsg("Team invitation recorded.");
    await load();
  }

  async function changeRole(memberId: string, role_code: RoleCode) {
    const res = await fetch("/api/organisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_member_role", member_id: memberId, role_code }),
    });
    if (!res.ok) {
      const data = await res.json();
      setMsg(data.error || "Insufficient role to change permissions.");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Role Management"
        subtitle="Manage team access across the 8 tenant-scoped RBAC roles."
        actions={
          <button
            type="button"
            onClick={() => setShowInvite(true)}
            className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <UserPlus className="w-4 h-4" /> Invite Member
          </button>
        }
      />

      {msg && (
        <div className="text-xs px-4 py-2.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-200">
          {msg}
        </div>
      )}

      <div className="miq-card overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading members...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Name / Email</th>
                  <th className="px-4 py-3 text-left font-medium">Department</th>
                  <th className="px-4 py-3 text-left font-medium">Role</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0B1220] dark:text-white">{m.full_name}</div>
                      <div className="text-xs font-mono text-slate-500">{m.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{m.department_name}</td>
                    <td className="px-4 py-3">
                      {m.role_code === "platform_super_admin" ? (
                        <span className="text-xs font-medium">{ROLE_LABELS[m.role_code]}</span>
                      ) : (
                        <select
                          aria-label={`Role for ${m.email}`}
                          value={m.role_code}
                          onChange={(e) => changeRole(m.id, e.target.value as RoleCode)}
                          className="miq-input !w-auto text-xs py-1"
                        >
                          <option value="organisation_owner">Organisation Owner</option>
                          <option value="organisation_admin">Organisation Admin</option>
                          <option value="operations_manager">Operations Manager</option>
                          <option value="production_manager">Production Manager</option>
                          <option value="maintenance_manager">Maintenance Manager</option>
                          <option value="operator">Operator</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-medium capitalize px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                        {m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">{formatDate(m.joined_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showInvite && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="miq-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Invite Team Member</h2>
              <button type="button" onClick={() => setShowInvite(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={sendInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Work Email *</label>
                <input type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} className="miq-input" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role</label>
                <select value={invite.role_code} onChange={(e) => setInvite({ ...invite, role_code: e.target.value as RoleCode })} className="miq-input">
                  <option value="organisation_admin">Organisation Admin</option>
                  <option value="operations_manager">Operations Manager</option>
                  <option value="production_manager">Production Manager</option>
                  <option value="maintenance_manager">Maintenance Manager</option>
                  <option value="operator">Operator</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Department</label>
                <select value={invite.department_id} onChange={(e) => setInvite({ ...invite, department_id: e.target.value })} className="miq-input">
                  <option value="">All Departments</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowInvite(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-[#2563EB] text-white font-medium rounded-lg">Send Invite</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
