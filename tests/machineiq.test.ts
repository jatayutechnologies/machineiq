import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_ACME_ORG_ID,
  DEMO_BHARAT_ORG_ID,
  resetStoreForTests,
  scopeByOrg,
} from "../src/lib/db";
import {
  calculateOEE,
  computePredictiveAssessment,
  generateMachineReading,
  runWhatIfSimulation,
} from "../src/lib/simulation";
import {
  hashPassword,
  sanitizeCsvValue,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "../src/lib/security";
import type { SimulationScenario } from "../src/lib/types";

test("Tenant isolation prevents Organisation A from reading Organisation B records", () => {
  const store = resetStoreForTests();
  const acmeMachines = scopeByOrg(store.machines, DEMO_ACME_ORG_ID);
  const bharatMachines = scopeByOrg(store.machines, DEMO_BHARAT_ORG_ID);

  assert.ok(acmeMachines.length >= 8, "Acme should have seeded machines");
  assert.ok(bharatMachines.length >= 1, "Bharat should have isolated machines");
  assert.ok(
    acmeMachines.every((m) => m.organisation_id === DEMO_ACME_ORG_ID),
    "No cross-tenant machines allowed in Acme query"
  );
  assert.ok(
    !acmeMachines.some((m) => m.machine_code === "BP-LAT-01"),
    "Acme must never see Bharat machine BP-LAT-01"
  );
  assert.ok(
    !bharatMachines.some((m) => m.machine_code === "VMC-01"),
    "Bharat must never see Acme machine VMC-01"
  );
});

test("Password hashing and HMAC session signing reject tampered credentials", () => {
  const hash = hashPassword("MachineIQ@2026");
  assert.equal(verifyPassword("MachineIQ@2026", hash), true);
  assert.equal(verifyPassword("WrongPassword", hash), false);

  const token = signSessionToken({
    userId: "u-1",
    email: "owner@acmemfg.demo",
    fullName: "Rajesh Kulkarni",
    organisationId: DEMO_ACME_ORG_ID,
    organisationName: "Acme Manufacturing Pvt. Ltd.",
    roleCode: "organisation_owner",
    isPlatformAdmin: false,
    exp: Date.now() + 60_000,
  });

  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.organisationId, DEMO_ACME_ORG_ID);

  const tampered = token.slice(0, -2) + "xx";
  assert.equal(verifySessionToken(tampered), null);
});

test("Simulation engine is deterministic for the same seed and tick index", () => {
  const store = resetStoreForTests();
  const machine = store.machines.find((m) => m.machine_code === "VMC-01")!;
  const category = store.machine_categories.find((c) => c.id === machine.category_id);

  const a = generateMachineReading({
    machine,
    category,
    scenario: "normal_operation",
    seed: 99123,
    tickIndex: 4,
    recordedAt: "2026-12-23T06:00:00.000Z",
  });
  const b = generateMachineReading({
    machine,
    category,
    scenario: "normal_operation",
    seed: 99123,
    tickIndex: 4,
    recordedAt: "2026-12-23T06:00:00.000Z",
  });

  assert.equal(a.reading.temperature_c, b.reading.temperature_c);
  assert.equal(a.reading.vibration_mm_s, b.reading.vibration_mm_s);
  assert.equal(a.reading.energy_kwh, b.reading.energy_kwh);
  assert.equal(a.reading.production_output, b.reading.production_output);
  assert.equal(a.reading.is_demo_data, true);
  assert.equal(a.reading.data_source, "demo_simulation");
});

test("All 7 simulation scenarios generate valid readings and appropriate alerts", () => {
  const store = resetStoreForTests();
  const machine = store.machines.find((m) => m.machine_code === "VMC-01")!;
  const category = store.machine_categories.find((c) => c.id === machine.category_id);

  const scenarios: SimulationScenario[] = [
    "normal_operation",
    "high_production_load",
    "low_production_demand",
    "machine_overheating",
    "excessive_vibration",
    "machine_breakdown",
    "recovery_after_maintenance",
  ];

  for (const scenario of scenarios) {
    const out = generateMachineReading({
      machine,
      category,
      scenario,
      seed: 12345,
      tickIndex: 3,
    });
    assert.ok(out.reading.health_score >= 5 && out.reading.health_score <= 100);
    if (scenario === "machine_breakdown") {
      assert.equal(out.reading.operating_speed_rpm, 0);
      assert.equal(out.reading.production_output, 0);
      assert.equal(out.alertCandidate?.severity, "critical");
    }
    if (scenario === "machine_overheating") {
      assert.equal(out.alertCandidate?.category, "temperature");
    }
    if (scenario === "excessive_vibration") {
      assert.equal(out.alertCandidate?.category, "vibration");
    }
  }
});

test("OEE formula matches Availability * Performance * Quality accurately", () => {
  const result = calculateOEE({
    plannedMinutes: 480,
    downtimeMinutes: 48, // Availability = 432/480 = 0.90
    idealCycleTimeSeconds: 30, // 2 units/min
    totalUnits: 777.6, // Performance = 388.8/432 = 0.90
    goodUnits: 738.72, // Quality = 0.95
  });
  assert.equal(result.availability_pct, 90);
  assert.equal(result.performance_pct, 90);
  assert.equal(result.quality_pct, 95);
  assert.equal(result.oee_pct, 76.95);
});

test("Predictive maintenance scorer flags high risk and marks synthetic warning", () => {
  const store = resetStoreForTests();
  const machine = store.machines.find((m) => m.machine_code === "PRS-01")!;
  const category = store.machine_categories.find((c) => c.id === machine.category_id);
  const readings = store.machine_readings.filter((r) => r.machine_id === machine.id);

  const pred = computePredictiveAssessment({ machine, category, recentReadings: readings });
  assert.equal(pred.is_simulated_data_warning, true);
  assert.ok(pred.failure_risk_pct >= 50, "Overheating press should score high risk");
  assert.ok(pred.anomalies.length >= 1, "Should include explainable anomalies");
});

test("What-if simulator clearly distinguishes projected estimates from baseline", () => {
  const res = runWhatIfSimulation(
    {
      productionUnits: 3000,
      oeePct: 80,
      downtimeHours: 10,
      energyKwh: 2000,
      operationalCostInr: 250000,
    },
    {
      demandChangePct: 20,
      capacityReductionPct: 10,
      additionalDowntimeHours: 6,
      maintenanceDelayDays: 4,
      energyIncreasePct: 15,
    },
    { energy_cost_per_kwh: 8.5, downtime_cost_per_hour: 4500 }
  );

  assert.ok(res.projected.downtimeHours > res.baseline.downtimeHours);
  assert.ok(res.projected.operationalCostInr > res.baseline.operationalCostInr);
  assert.match(res.disclaimer, /ESTIMATED/);
});

test("CSV sanitizer neutralizes spreadsheet formula injection", () => {
  assert.equal(sanitizeCsvValue("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(sanitizeCsvValue("+1+1"), "'+1+1");
  assert.equal(sanitizeCsvValue("normal, value"), '"normal, value"');
});
