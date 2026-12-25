import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const patchAlertSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["acknowledge", "resolve", "assign", "mark_notifications_read"]),
  assigned_to_name: z.string().max(100).optional(),
  resolution_notes: z.string().max(500).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const org = store.organisations.find((o) => o.id === orgId);
  const machines = scopeByOrg(store.machines, orgId);
  const alerts = scopeByOrg(store.alerts, orgId)
    .sort((a, b) => new Date(b.triggered_at).getTime() - new Date(a.triggered_at).getTime())
    .map((a) => ({
      ...a,
      machine_code: machines.find((m) => m.id === a.machine_id)?.machine_code ?? null,
    }));
  const notifications = scopeByOrg(store.notifications, orgId).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return NextResponse.json({
    alerts,
    notifications,
    thresholds: {
      temp_warning_c: org?.settings.temp_warning_c ?? 70,
      temp_critical_c: org?.settings.temp_critical_c ?? 82,
      vibration_warning_mm_s: org?.settings.vibration_warning_mm_s ?? 4.2,
      vibration_critical_mm_s: org?.settings.vibration_critical_mm_s ?? 6.8,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
    "maintenance_manager",
    "operator",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = patchAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid alert action." }, { status: 400 });
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;

  if (parsed.data.action === "mark_notifications_read") {
    for (const n of store.notifications) {
      if (n.organisation_id === orgId) n.is_read = true;
    }
    saveStore(store);
  await flushStore();
    return NextResponse.json({ ok: true });
  }

  const alert = store.alerts.find(
    (a) => a.id === parsed.data.id && a.organisation_id === orgId
  );
  if (!alert) {
    return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  if (parsed.data.action === "acknowledge") {
    alert.status = "acknowledged";
    alert.acknowledged_by = auth.session.userId;
    alert.acknowledged_at = now;
  } else if (parsed.data.action === "resolve") {
    alert.status = "resolved";
    alert.resolved_at = now;
    alert.resolution_notes = parsed.data.resolution_notes || "Resolved by operator.";
  } else if (parsed.data.action === "assign") {
    alert.assigned_to_name = parsed.data.assigned_to_name || auth.session.fullName;
  }

  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: `alert.${parsed.data.action}`,
    entity_type: "alert",
    entity_id: alert.id,
    details: { title: alert.title, status: alert.status },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ alert });
}
