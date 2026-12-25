import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_org"),
    name: z.string().min(2).max(140).optional(),
    industry: z.string().min(2).max(120).optional(),
    city: z.string().max(80).optional(),
    state: z.string().max(80).optional(),
    contact_email: z.string().email().optional(),
    settings: z
      .object({
        oee_target: z.number().min(10).max(100).optional(),
        energy_cost_per_kwh: z.number().positive().optional(),
        downtime_cost_per_hour: z.number().min(0).optional(),
        temp_warning_c: z.number().min(20).max(250).optional(),
        temp_critical_c: z.number().min(25).max(260).optional(),
        vibration_warning_mm_s: z.number().positive().optional(),
        vibration_critical_mm_s: z.number().positive().optional(),
      })
      .optional(),
  }),
  z.object({
    action: z.literal("add_department"),
    code: z.string().min(2).max(12),
    name: z.string().min(2).max(80),
    target_oee: z.number().min(10).max(100).default(85),
    energy_budget_kwh: z.number().positive().default(10000),
  }),
  z.object({
    action: z.literal("invite_member"),
    email: z.string().email(),
    role_code: z.enum([
      "organisation_admin",
      "operations_manager",
      "production_manager",
      "maintenance_manager",
      "operator",
      "viewer",
    ]),
    department_id: z.string().optional(),
  }),
  z.object({
    action: z.literal("update_member_role"),
    member_id: z.string().min(1),
    role_code: z.enum([
      "organisation_owner",
      "organisation_admin",
      "operations_manager",
      "production_manager",
      "maintenance_manager",
      "operator",
      "viewer",
    ]),
  }),
]);

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const organisation = store.organisations.find((o) => o.id === orgId);
  const departments = scopeByOrg(store.departments, orgId);
  const lines = scopeByOrg(store.production_lines, orgId);
  const integrations = scopeByOrg(store.integration_sources, orgId);
  const auditLogs = scopeByOrg(store.audit_logs, orgId).slice(0, 40);
  const members = scopeByOrg(store.organisation_members, orgId).map((m) => {
    const profile = store.profiles.find((p) => p.id === m.user_id);
    const dept = departments.find((d) => d.id === m.department_id);
    return {
      id: m.id,
      user_id: m.user_id,
      email: profile?.email ?? m.invited_email ?? "—",
      full_name: profile?.full_name ?? "Pending Invitation",
      job_title: profile?.job_title ?? "—",
      role_code: m.role_code,
      department_name: dept?.name ?? "All Departments",
      status: m.status,
      joined_at: m.joined_at,
    };
  });

  return NextResponse.json({
    organisation,
    departments,
    lines,
    members,
    roles: store.roles,
    integrations,
    auditLogs,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["organisation_owner", "organisation_admin"]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid organisation update." },
      { status: 400 }
    );
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const org = store.organisations.find((o) => o.id === orgId);
  if (!org) {
    return NextResponse.json({ error: "Organisation not found." }, { status: 404 });
  }

  const input = parsed.data;

  if (input.action === "update_org") {
    if (input.name) org.name = input.name.trim();
    if (input.industry) org.industry = input.industry;
    if (input.city) org.city = input.city.trim();
    if (input.state) org.state = input.state.trim();
    if (input.contact_email) org.contact_email = input.contact_email;
    if (input.settings) {
      org.settings = { ...org.settings, ...input.settings };
    }
    org.updated_at = new Date().toISOString();
    recordAudit(store, {
      organisation_id: orgId,
      user_id: auth.session.userId,
      user_email: auth.session.email,
      action: "organisation.updated",
      entity_type: "organisation",
      entity_id: orgId,
      details: { updated_fields: Object.keys(input) },
    });
    saveStore(store);
  await flushStore();
    return NextResponse.json({ organisation: org });
  }

  if (input.action === "add_department") {
    const dept = {
      id: `dept-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      target_oee: input.target_oee,
      energy_budget_kwh: input.energy_budget_kwh,
      created_at: new Date().toISOString(),
    };
    store.departments.push(dept);
    recordAudit(store, {
      organisation_id: orgId,
      user_id: auth.session.userId,
      user_email: auth.session.email,
      action: "department.created",
      entity_type: "department",
      entity_id: dept.id,
      details: { code: dept.code, name: dept.name },
    });
    saveStore(store);
  await flushStore();
    return NextResponse.json({ department: dept }, { status: 201 });
  }

  if (input.action === "invite_member") {
    const role = store.roles.find((r) => r.code === input.role_code)!;
    const member = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      invited_email: input.email.trim().toLowerCase(),
      role_id: role.id,
      role_code: input.role_code,
      department_id: input.department_id,
      status: "invited" as const,
      joined_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    store.organisation_members.push(member);
    recordAudit(store, {
      organisation_id: orgId,
      user_id: auth.session.userId,
      user_email: auth.session.email,
      action: "member.invited",
      entity_type: "organisation_member",
      entity_id: member.id,
      details: { email: member.invited_email, role: member.role_code },
    });
    saveStore(store);
  await flushStore();
    return NextResponse.json({ member }, { status: 201 });
  }

  // update_member_role
  const member = store.organisation_members.find(
    (m) => m.id === input.member_id && m.organisation_id === orgId
  );
  if (!member) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }
  const role = store.roles.find((r) => r.code === input.role_code)!;
  member.role_id = role.id;
  member.role_code = input.role_code;
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "member.role_updated",
    entity_type: "organisation_member",
    entity_id: member.id,
    details: { role: member.role_code },
  });
  saveStore(store);
  await flushStore();
  return NextResponse.json({ member });
}
