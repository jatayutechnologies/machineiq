import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const createMachineSchema = z.object({
  machine_code: z.string().min(2).max(30),
  name: z.string().min(2).max(120),
  department_id: z.string().min(1),
  production_line_id: z.string().min(1),
  category_id: z.string().min(1),
  manufacturer: z.string().min(2).max(100),
  model_number: z.string().min(1).max(80),
  serial_number: z.string().min(2).max(80),
  status: z
    .enum(["operational", "idle", "warning", "critical", "maintenance", "offline"])
    .default("operational"),
  ideal_cycle_time_sec: z.number().positive().default(30),
  rated_power_kw: z.number().positive().default(18),
  purchase_date: z.string().optional(),
  installation_date: z.string().optional(),
  specifications: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const machines = scopeByOrg(store.machines, orgId);
  const departments = scopeByOrg(store.departments, orgId);
  const lines = scopeByOrg(store.production_lines, orgId);
  const categories = store.machine_categories;
  const readings = scopeByOrg(store.machine_readings, orgId);

  const enriched = machines.map((m) => {
    const latest = readings
      .filter((r) => r.machine_id === m.id)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0];
    return {
      ...m,
      department_name: departments.find((d) => d.id === m.department_id)?.name ?? "—",
      line_name: lines.find((l) => l.id === m.production_line_id)?.name ?? "—",
      category_name: categories.find((c) => c.id === m.category_id)?.name ?? "—",
      latest_reading: latest ?? null,
    };
  });

  return NextResponse.json({
    machines: enriched,
    departments,
    lines,
    categories,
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

  try {
    const body = await request.json();
    const parsed = createMachineSchema.safeParse({
      ...body,
      ideal_cycle_time_sec: Number(body.ideal_cycle_time_sec ?? 30),
      rated_power_kw: Number(body.rated_power_kw ?? 18),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid machine data." },
        { status: 400 }
      );
    }

    const store = await ensureStoreReady();
    const orgId = auth.session.organisationId;

    const existing = scopeByOrg(store.machines, orgId);
    if (existing.some((m) => m.machine_code.toLowerCase() === parsed.data.machine_code.toLowerCase())) {
      return NextResponse.json(
        { error: `Machine ID "${parsed.data.machine_code}" already exists in your organisation.` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const newMachine = {
      id: `m-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      department_id: parsed.data.department_id,
      production_line_id: parsed.data.production_line_id,
      category_id: parsed.data.category_id,
      machine_code: parsed.data.machine_code.trim().toUpperCase(),
      name: parsed.data.name.trim(),
      manufacturer: parsed.data.manufacturer.trim(),
      model_number: parsed.data.model_number.trim(),
      serial_number: parsed.data.serial_number.trim(),
      purchase_date: parsed.data.purchase_date,
      installation_date: parsed.data.installation_date,
      status: parsed.data.status,
      health_score: 95,
      ideal_cycle_time_sec: parsed.data.ideal_cycle_time_sec,
      rated_power_kw: parsed.data.rated_power_kw,
      specifications: parsed.data.specifications ?? { spindle_rpm: 2800 },
      is_demo_data: false,
      created_at: now,
      updated_at: now,
    };

    store.machines.push(newMachine);
    recordAudit(store, {
      organisation_id: orgId,
      user_id: auth.session.userId,
      user_email: auth.session.email,
      action: "machine.created",
      entity_type: "machine",
      entity_id: newMachine.id,
      details: { machine_code: newMachine.machine_code, name: newMachine.name },
    });
    saveStore(store);
  await flushStore();

    return NextResponse.json({ machine: newMachine }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
