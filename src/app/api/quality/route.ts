import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const createInspectionSchema = z.object({
  batch_number: z.string().min(2).max(50),
  product_name: z.string().min(2).max(120),
  production_order_id: z.string().optional().nullable(),
  machine_id: z.string().optional().nullable(),
  department_id: z.string().min(1),
  sample_size: z.number().int().positive(),
  accepted_quantity: z.number().int().min(0),
  rejected_quantity: z.number().int().min(0),
  defect_category: z.string().max(120).optional(),
  severity: z.enum(["none", "minor", "major", "critical"]).default("none"),
  notes: z.string().max(400).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const inspections = scopeByOrg(store.quality_inspections, orgId).sort(
    (a, b) => new Date(b.inspected_at).getTime() - new Date(a.inspected_at).getTime()
  );
  return NextResponse.json({
    inspections,
    departments: scopeByOrg(store.departments, orgId),
    machines: scopeByOrg(store.machines, orgId),
    orders: scopeByOrg(store.production_orders, orgId),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
    "operator",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = createInspectionSchema.safeParse({
    ...body,
    sample_size: Number(body.sample_size),
    accepted_quantity: Number(body.accepted_quantity),
    rejected_quantity: Number(body.rejected_quantity),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid inspection record." },
      { status: 400 }
    );
  }

  const rejRate =
    parsed.data.sample_size > 0
      ? (parsed.data.rejected_quantity / parsed.data.sample_size) * 100
      : 0;
  const status: "passed" | "conditional" | "failed" =
    rejRate >= 8 ? "failed" : rejRate >= 3 ? "conditional" : "passed";

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const inspection = {
    id: `qi-${crypto.randomUUID().slice(0, 8)}`,
    organisation_id: orgId,
    inspection_code: `QI-${new Date().getFullYear()}-${820 + store.quality_inspections.length}`,
    batch_number: parsed.data.batch_number.trim(),
    product_name: parsed.data.product_name.trim(),
    production_order_id: parsed.data.production_order_id || null,
    machine_id: parsed.data.machine_id || null,
    department_id: parsed.data.department_id,
    inspector_name: auth.session.fullName,
    sample_size: parsed.data.sample_size,
    accepted_quantity: parsed.data.accepted_quantity,
    rejected_quantity: parsed.data.rejected_quantity,
    defect_category: parsed.data.defect_category,
    severity: parsed.data.severity,
    status,
    notes: parsed.data.notes,
    is_demo_data: false,
    inspected_at: new Date().toISOString(),
  };

  store.quality_inspections.unshift(inspection);
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "quality_inspection.created",
    entity_type: "quality_inspection",
    entity_id: inspection.id,
    details: { batch: inspection.batch_number, status },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ inspection }, { status: 201 });
}
