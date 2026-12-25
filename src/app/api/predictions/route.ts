import { NextResponse } from "next/server";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";
import { computePredictiveAssessment } from "@/lib/simulation";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const machines = scopeByOrg(store.machines, orgId);
  const predictions = scopeByOrg(store.predictions, orgId).sort(
    (a, b) => b.failure_risk_pct - a.failure_risk_pct
  );

  return NextResponse.json({
    predictions: predictions.map((p) => ({
      ...p,
      machine: machines.find((m) => m.id === p.machine_id) ?? null,
    })),
    modelInfo: {
      activeRuntimeModel: "Rule-Based Explainable Scorer v1 (rule_based_v1)",
      offlinePipeline: "ml/predictive_maintenance.py (Scikit-learn RandomForestClassifier + IsolationForest)",
      syntheticDataNotice:
        "All predictive maintenance risk scores and evaluation metrics shown in Demo Mode are derived from synthetic simulation readings and are NOT proof of real-world industrial accuracy.",
      sampleMetricsFromSyntheticValidation: {
        note: "Illustrative pipeline validation targets; execute python3 ml/predictive_maintenance.py after installing scikit-learn for live run.",
        features: [
          "temperature_c",
          "vibration_mm_s",
          "machine_load_pct",
          "operating_speed_rpm",
          "energy_kwh",
          "runtime_minutes",
        ],
      },
    },
  });
}

export async function POST() {
  const auth = await requireRole([
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "maintenance_manager",
  ]);
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const machines = scopeByOrg(store.machines, orgId);
  const catMap = new Map(store.machine_categories.map((c) => [c.id, c]));
  const updated = [];

  for (const m of machines) {
    const readings = store.machine_readings.filter(
      (r) => r.machine_id === m.id && r.organisation_id === orgId
    );
    const pred = computePredictiveAssessment({
      machine: m,
      category: catMap.get(m.category_id),
      recentReadings: readings,
    });
    const idx = store.predictions.findIndex(
      (p) => p.machine_id === m.id && p.organisation_id === orgId
    );
    if (idx >= 0) store.predictions[idx] = pred;
    else store.predictions.push(pred);
    updated.push(pred);
  }

  saveStore(store);
  await flushStore();
  return NextResponse.json({ predictions: updated, recomputed: updated.length });
}
