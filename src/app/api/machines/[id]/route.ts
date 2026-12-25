import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";
import { calculateOEE } from "@/lib/simulation";

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  status: z
    .enum(["operational", "idle", "warning", "critical", "maintenance", "offline"])
    .optional(),
  manufacturer: z.string().min(2).max(100).optional(),
  model_number: z.string().min(1).max(80).optional(),
  department_id: z.string().optional(),
  production_line_id: z.string().optional(),
  ideal_cycle_time_sec: z.number().positive().optional(),
  rated_power_kw: z.number().positive().optional(),
  next_maintenance_date: z.string().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  // Strict tenant isolation: lookup strictly constrained to caller's organisation_id
  const machine = scopeByOrg(store.machines, orgId).find((m) => m.id === id);
  if (!machine) {
    return NextResponse.json({ error: "Machine not found." }, { status: 404 });
  }

  const readings = scopeByOrg(store.machine_readings, orgId)
    .filter((r) => r.machine_id === id)
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime())
    .slice(-40);
  const workOrders = scopeByOrg(store.maintenance_work_orders, orgId).filter(
    (w) => w.machine_id === id
  );
  const maintenanceLogs = scopeByOrg(store.maintenance_logs, orgId).filter(
    (l) => l.machine_id === id
  );
  const alerts = scopeByOrg(store.alerts, orgId).filter((a) => a.machine_id === id);
  const prediction = scopeByOrg(store.predictions, orgId).find((p) => p.machine_id === id) ?? null;

  const runMin = readings.reduce((s, r) => s + r.runtime_minutes, 0);
  const downMin = readings.reduce((s, r) => s + r.downtime_minutes, 0);
  const units = readings.reduce((s, r) => s + r.production_output, 0);
  const defects = readings.reduce((s, r) => s + r.defect_count, 0);

  const oee = calculateOEE({
    plannedMinutes: runMin + downMin,
    downtimeMinutes: downMin,
    idealCycleTimeSeconds: machine.ideal_cycle_time_sec,
    totalUnits: units,
    goodUnits: Math.max(0, units - defects),
  });

  return NextResponse.json({
    machine,
    department: store.departments.find((d) => d.id === machine.department_id) ?? null,
    line: store.production_lines.find((l) => l.id === machine.production_line_id) ?? null,
    category: store.machine_categories.find((c) => c.id === machine.category_id) ?? null,
    readings,
    workOrders,
    maintenanceLogs,
    alerts,
    prediction,
    oee,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "maintenance_manager",
  ]);
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const machine = store.machines.find((m) => m.id === id && m.organisation_id === orgId);
  if (!machine) {
    return NextResponse.json({ error: "Machine not found." }, { status: 404 });
  }

  Object.assign(machine, parsed.data, { updated_at: new Date().toISOString() });
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "machine.updated",
    entity_type: "machine",
    entity_id: id,
    details: parsed.data,
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ machine });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
  ]);
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const idx = store.machines.findIndex((m) => m.id === id && m.organisation_id === orgId);
  if (idx === -1) {
    return NextResponse.json({ error: "Machine not found." }, { status: 404 });
  }

  const [removed] = store.machines.splice(idx, 1);
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "machine.deleted",
    entity_type: "machine",
    entity_id: id,
    details: { machine_code: removed?.machine_code },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ deleted: true, id });
}
