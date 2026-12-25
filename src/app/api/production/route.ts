import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const createOrderSchema = z.object({
  product_name: z.string().min(2).max(120),
  product_sku: z.string().min(2).max(40),
  department_id: z.string().min(1),
  production_line_id: z.string().min(1),
  machine_id: z.string().optional().nullable(),
  shift_name: z.enum([
    "Shift A (06:00-14:00)",
    "Shift B (14:00-22:00)",
    "Shift C (22:00-06:00)",
  ]),
  target_quantity: z.number().int().positive(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  notes: z.string().max(400).optional(),
});

const patchOrderSchema = z.object({
  id: z.string().min(1),
  actual_quantity: z.number().int().min(0).optional(),
  rejected_quantity: z.number().int().min(0).optional(),
  status: z
    .enum(["planned", "scheduled", "in_progress", "completed", "on_hold", "cancelled"])
    .optional(),
  log_units: z.number().int().min(0).optional(),
  log_rejected: z.number().int().min(0).optional(),
  downtime_minutes: z.number().min(0).optional(),
  downtime_reason: z.string().max(200).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  return NextResponse.json({
    orders: scopeByOrg(store.production_orders, orgId),
    logs: scopeByOrg(store.production_logs, orgId).sort(
      (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
    ),
    departments: scopeByOrg(store.departments, orgId),
    lines: scopeByOrg(store.production_lines, orgId),
    machines: scopeByOrg(store.machines, orgId),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = createOrderSchema.safeParse({
    ...body,
    target_quantity: Number(body.target_quantity),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid production order." },
      { status: 400 }
    );
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const now = new Date();
  const orderNumber = `PO-${now.getFullYear()}-${1100 + store.production_orders.length}`;
  const order = {
    id: `po-${crypto.randomUUID().slice(0, 8)}`,
    organisation_id: orgId,
    order_number: orderNumber,
    product_name: parsed.data.product_name.trim(),
    product_sku: parsed.data.product_sku.trim().toUpperCase(),
    department_id: parsed.data.department_id,
    production_line_id: parsed.data.production_line_id,
    machine_id: parsed.data.machine_id || null,
    shift_name: parsed.data.shift_name,
    target_quantity: parsed.data.target_quantity,
    actual_quantity: 0,
    rejected_quantity: 0,
    priority: parsed.data.priority,
    status: "scheduled" as const,
    planned_start: now.toISOString(),
    planned_end: new Date(now.getTime() + 8 * 3600 * 1000).toISOString(),
    is_demo_data: false,
    notes: parsed.data.notes,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  };

  store.production_orders.unshift(order);
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "production_order.created",
    entity_type: "production_order",
    entity_id: order.id,
    details: { order_number: orderNumber, target_quantity: order.target_quantity },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ order }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
    "operator",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid production update." }, { status: 400 });
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const order = store.production_orders.find(
    (o) => o.id === parsed.data.id && o.organisation_id === orgId
  );
  if (!order) {
    return NextResponse.json({ error: "Production order not found." }, { status: 404 });
  }

  if (parsed.data.status) order.status = parsed.data.status;
  if (parsed.data.actual_quantity !== undefined) order.actual_quantity = parsed.data.actual_quantity;
  if (parsed.data.rejected_quantity !== undefined) order.rejected_quantity = parsed.data.rejected_quantity;

  if (parsed.data.log_units && parsed.data.log_units > 0) {
    order.actual_quantity += parsed.data.log_units;
    order.rejected_quantity += parsed.data.log_rejected ?? 0;
    if (order.status === "scheduled" || order.status === "planned") {
      order.status = "in_progress";
    }
    if (order.actual_quantity >= order.target_quantity) {
      order.status = "completed";
    }
    store.production_logs.unshift({
      id: `pl-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      production_order_id: order.id,
      machine_id: order.machine_id,
      operator_name: auth.session.fullName,
      shift_name: order.shift_name,
      units_produced: parsed.data.log_units,
      units_rejected: parsed.data.log_rejected ?? 0,
      runtime_minutes: Math.max(0, 480 - (parsed.data.downtime_minutes ?? 0)),
      downtime_minutes: parsed.data.downtime_minutes ?? 0,
      downtime_reason: parsed.data.downtime_reason,
      is_demo_data: false,
      logged_at: new Date().toISOString(),
    });
  }

  order.updated_at = new Date().toISOString();
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "production_order.updated",
    entity_type: "production_order",
    entity_id: order.id,
    details: { status: order.status, actual_quantity: order.actual_quantity },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ order });
}
