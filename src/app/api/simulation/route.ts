import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";
import { computePredictiveAssessment, generateMachineReading } from "@/lib/simulation";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    name: z.string().min(2).max(100),
    scenario: z.enum([
      "normal_operation",
      "high_production_load",
      "low_production_demand",
      "machine_overheating",
      "excessive_vibration",
      "machine_breakdown",
      "recovery_after_maintenance",
    ]),
    random_seed: z.number().int().min(1).max(999999999),
    interval_seconds: z.number().int().min(1).max(300).default(5),
    machine_ids: z.array(z.string()).optional(),
  }),
  z.object({
    action: z.literal("tick"),
    session_id: z.string().min(1),
  }),
  z.object({
    action: z.literal("stop"),
    session_id: z.string().min(1),
  }),
]);

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const sessions = scopeByOrg(store.simulation_sessions, orgId).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const machines = scopeByOrg(store.machines, orgId);
  const readings = scopeByOrg(store.machine_readings, orgId)
    .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())
    .slice(0, 60);

  return NextResponse.json({
    sessions,
    machines,
    recentReadings: readings,
    isDemoSimulation: true,
  });
}

export async function POST(request: Request) {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
    "maintenance_manager",
  ]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid simulation request." },
      { status: 400 }
    );
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const orgMachines = scopeByOrg(store.machines, orgId);
  const catMap = new Map(store.machine_categories.map((c) => [c.id, c]));

  const input = parsed.data;

  if (input.action === "start") {
    // Stop any previously running session in this org cleanly
    for (const s of store.simulation_sessions) {
      if (s.organisation_id === orgId && s.status === "running") {
        s.status = "stopped";
        s.stopped_at = new Date().toISOString();
      }
    }

    const targetIds =
      input.machine_ids && input.machine_ids.length > 0
        ? input.machine_ids.filter((id) => orgMachines.some((m) => m.id === id))
        : orgMachines.map((m) => m.id);

    const session = {
      id: `sim-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      created_by: auth.session.userId,
      name: input.name.trim(),
      scenario: input.scenario,
      random_seed: input.random_seed,
      interval_seconds: input.interval_seconds,
      machine_ids: targetIds,
      status: "running" as const,
      ticks_generated: 0,
      started_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    store.simulation_sessions.unshift(session);
    recordAudit(store, {
      organisation_id: orgId,
      user_id: auth.session.userId,
      user_email: auth.session.email,
      action: "simulation.started",
      entity_type: "simulation_session",
      entity_id: session.id,
      details: { scenario: session.scenario, seed: session.random_seed },
    });
    saveStore(store);
  await flushStore();
    return NextResponse.json({ session }, { status: 201 });
  }

  if (input.action === "tick") {
    const sessionId = input.session_id;
    const sim = store.simulation_sessions.find(
      (s) => s.id === sessionId && s.organisation_id === orgId
    );
    if (!sim) {
      return NextResponse.json({ error: "Simulation session not found." }, { status: 404 });
    }
    if (sim.status !== "running") {
      return NextResponse.json({ error: "Simulation session is not running." }, { status: 409 });
    }

    const generated = [];
    const alertsCreated = [];
    const now = new Date().toISOString();

    for (const machineId of sim.machine_ids) {
      const machine = store.machines.find(
        (m) => m.id === machineId && m.organisation_id === orgId
      );
      if (!machine) continue;

      const tick = generateMachineReading({
        machine,
        category: catMap.get(machine.category_id),
        scenario: sim.scenario,
        seed: sim.random_seed,
        tickIndex: sim.ticks_generated,
        simulationSessionId: sim.id,
        recordedAt: now,
        intervalMinutes: 15,
      });

      store.machine_readings.push(tick.reading);
      machine.health_score = tick.reading.health_score;
      machine.status = tick.nextStatus;
      machine.updated_at = now;
      generated.push(tick.reading);

      // Keep rolling energy readings updated
      store.energy_readings.push({
        id: `en-${crypto.randomUUID().slice(0, 8)}`,
        organisation_id: orgId,
        machine_id: machine.id,
        department_id: machine.department_id,
        energy_kwh: tick.reading.energy_kwh,
        peak_demand_kw: Number((machine.rated_power_kw * (tick.reading.machine_load_pct / 100)).toFixed(2)),
        power_factor: tick.reading.machine_load_pct > 95 ? 0.81 : 0.93,
        cost_inr: Number((tick.reading.energy_kwh * 8.5).toFixed(2)),
        is_abnormal: tick.reading.machine_load_pct > 98 || sim.scenario === "machine_overheating",
        data_source: "demo_simulation",
        is_demo_data: true,
        recorded_at: now,
      });

      // Refresh predictive assessment for this machine
      const mReadings = store.machine_readings.filter(
        (r) => r.machine_id === machine.id && r.organisation_id === orgId
      );
      const pred = computePredictiveAssessment({
        machine,
        category: catMap.get(machine.category_id),
        recentReadings: mReadings,
      });
      const existingPredIdx = store.predictions.findIndex(
        (p) => p.machine_id === machine.id && p.organisation_id === orgId
      );
      if (existingPredIdx >= 0) {
        store.predictions[existingPredIdx] = pred;
      } else {
        store.predictions.push(pred);
      }

      if (tick.alertCandidate) {
        const alert = {
          id: `al-${crypto.randomUUID().slice(0, 8)}`,
          organisation_id: orgId,
          machine_id: machine.id,
          department_id: machine.department_id,
          ...tick.alertCandidate,
          status: "active" as const,
          is_demo_data: true,
          triggered_at: now,
        };
        store.alerts.unshift(alert);
        store.notifications.unshift({
          id: `nt-${crypto.randomUUID().slice(0, 8)}`,
          organisation_id: orgId,
          alert_id: alert.id,
          title: alert.title,
          message: alert.message,
          type: alert.severity === "critical" ? "danger" : "warning",
          link_url: "/dashboard/alerts",
          is_read: false,
          created_at: now,
        });
        alertsCreated.push(alert);
      }
    }

    // Cap reading history size to keep local JSON store snappy
    if (store.machine_readings.length > 2000) {
      store.machine_readings = store.machine_readings.slice(-1600);
    }

    sim.ticks_generated += 1;
    saveStore(store);
  await flushStore();

    return NextResponse.json({
      session: sim,
      readingsGenerated: generated.length,
      readings: generated,
      alertsCreated,
    });
  }

  // Stop action
  const sim = store.simulation_sessions.find(
    (s) => s.id === input.session_id && s.organisation_id === orgId
  );
  if (!sim) {
    return NextResponse.json({ error: "Simulation session not found." }, { status: 404 });
  }
  sim.status = "stopped";
  sim.stopped_at = new Date().toISOString();
  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "simulation.stopped",
    entity_type: "simulation_session",
    entity_id: sim.id,
    details: { ticks_generated: sim.ticks_generated },
  });
  saveStore(store);
  await flushStore();
  return NextResponse.json({ session: sim });
}
