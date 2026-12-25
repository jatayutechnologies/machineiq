import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const createWOSchema = z.object({
  machine_id: z.string().min(1),
  title: z.string().min(3).max(140),
  description: z.string().max(600).optional(),
  maintenance_type: z.enum(["preventive", "corrective", "predictive", "inspection"]),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  assigned_technician_name: z.string().max(100).optional(),
  scheduled_date: z.string().min(8),
  estimated_hours: z.number().positive().default(2),
  estimated_cost_inr: z.number().min(0).default(0),
});

const patchWOSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "assigned", "in_progress", "completed", "overdue"]).optional(),
  assigned_technician_name: z.string().max(100).optional(),
  actual_cost_inr: z.number().min(0).optional(),
  actual_hours: z.number().min(0).optional(),
  resolution_notes: z.string().max(600).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  return NextResponse.json({
    workOrders: scopeByOrg(store.maintenance_work_orders, orgId),
    logs: scopeByOrg(store.maintenance_logs, orgId).sort(
      (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
    ),
    machines: scopeByOrg(store.machines, orgId),
    predictions: scopeByOrg(store.predictions, orgId),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "maintenance_manager",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = createWOSchema.safeParse({
    ...body,
    estimated_hours: Number(body.estimated_hours ?? 2),
    estimated_cost_inr: Number(body.estimated_cost_inr ?? 0),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid work order payload." },
      { status: 400 }
    );
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const machine = store.machines.find(
    (m) => m.id === parsed.data.machine_id && m.organisation_id === orgId
  );
  if (!machine) {
    return NextResponse.json({ error: "Selected machine not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const woNumber = `WO-${new Date().getFullYear()}-${310 + store.maintenance_work_orders.length}`;
  const workOrder = {
    id: `wo-${crypto.randomUUID().slice(0, 8)}`,
    organisation_id: orgId,
    work_order_number: woNumber,
    machine_id: parsed.data.machine_id,
    title: parsed.data.title.trim(),
    description: parsed.data.description,
    maintenance_type: parsed.data.maintenance_type,
    priority: parsed.data.priority,
    status: parsed.data.assigned_technician_name ? ("assigned" as const) : ("open" as const),
    assigned_technician_name: parsed.data.assigned_technician_name,
    scheduled_date: parsed.data.scheduled_date,
    estimated_hours: parsed.data.estimated_hours,
    estimated_cost_inr: parsed.data.estimated_cost_inr,
    actual_cost_inr: 0,
    is_demo_data: false,
    created_at: now,
    updated_at: now,
  };

  store.maintenance_work_orders.unshift(workOrder);
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "work_order.created",
    entity_type: "maintenance_work_order",
    entity_id: workOrder.id,
    details: { wo_number: woNumber, machine_code: machine.machine_code },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ workOrder }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "maintenance_manager",
    "operator",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = patchWOSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid work order update." }, { status: 400 });
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const wo = store.maintenance_work_orders.find(
    (w) => w.id === parsed.data.id && w.organisation_id === orgId
  );
  if (!wo) {
    return NextResponse.json({ error: "Work order not found." }, { status: 404 });
  }

  if (parsed.data.status) wo.status = parsed.data.status;
  if (parsed.data.assigned_technician_name !== undefined) {
    wo.assigned_technician_name = parsed.data.assigned_technician_name;
  }
  if (parsed.data.actual_cost_inr !== undefined) wo.actual_cost_inr = parsed.data.actual_cost_inr;
  if (parsed.data.actual_hours !== undefined) wo.actual_hours = parsed.data.actual_hours;
  if (parsed.data.resolution_notes !== undefined) wo.resolution_notes = parsed.data.resolution_notes;

  if (parsed.data.status === "completed") {
    wo.completed_date = new Date().toISOString().split("T")[0];
    store.maintenance_logs.unshift({
      id: `ml-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      work_order_id: wo.id,
      machine_id: wo.machine_id,
      technician_name: wo.assigned_technician_name || auth.session.fullName,
      action_taken: parsed.data.resolution_notes || `Completed ${wo.title}`,
      downtime_minutes: Math.round((wo.actual_hours ?? wo.estimated_hours) * 60),
      cost_inr: wo.actual_cost_inr || wo.estimated_cost_inr,
      is_demo_data: false,
      logged_at: new Date().toISOString(),
    });
  }

  wo.updated_at = new Date().toISOString();
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "work_order.updated",
    entity_type: "maintenance_work_order",
    entity_id: wo.id,
    details: { status: wo.status },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ workOrder: wo });
}
