import type {
  AlertSeverity,
  Machine,
  MachineCategory,
  MachineReading,
  MachineStatus,
  OEEResult,
  OrganisationSettings,
  Prediction,
  SimulationScenario,
} from "./types";

/**
 * Deterministic seeded PRNG (Mulberry32) so simulation scenarios
 * are 100% repeatable for a given random seed and tick index.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

export interface GeneratedTick {
  reading: MachineReading;
  nextStatus: MachineStatus;
  alertCandidate?: {
    title: string;
    message: string;
    severity: AlertSeverity;
    category: "temperature" | "vibration" | "equipment" | "energy";
    metric_name: string;
    metric_value: number;
    threshold_value: number;
  };
}

/**
 * Generate a single logically consistent synthetic reading for a machine
 * under the selected simulation scenario.
 */
export function generateMachineReading(params: {
  machine: Machine;
  category?: MachineCategory;
  scenario: SimulationScenario;
  seed: number;
  tickIndex: number;
  simulationSessionId?: string | null;
  recordedAt?: string;
  intervalMinutes?: number;
}): GeneratedTick {
  const {
    machine,
    category,
    scenario,
    seed,
    tickIndex,
    simulationSessionId = null,
    recordedAt = new Date().toISOString(),
    intervalMinutes = 15,
  } = params;

  // Derive deterministic per-machine, per-tick seed
  const machineHash = machine.machine_code
    .split("")
    .reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const rng = createSeededRng((seed ^ machineHash) + tickIndex * 104729);
  const jitter = (spread: number) => (rng() - 0.5) * 2 * spread;

  const isMoulding = category?.code === "INJ_MOULD";
  const baseTemp = isMoulding ? 192 : 56;
  const tempWarn = category?.default_temp_warning ?? 70;
  const tempCrit = category?.default_temp_critical ?? 82;
  const vibWarn = category?.default_vibration_warning ?? 4.2;
  const vibCrit = category?.default_vibration_critical ?? 6.8;
  const baseRpm = Number(machine.specifications?.spindle_rpm ?? 2800);

  let temperature = baseTemp + jitter(3.2);
  let vibration = 2.1 + jitter(0.55);
  let loadPct = 70 + jitter(9);
  let speedRatio = 0.85 + jitter(0.08);
  let runtime = intervalMinutes;
  let downtime = 0;
  let health = clamp(machine.health_score + jitter(0.8), 10, 99);
  let defectRate = 0.015;
  let nextStatus: MachineStatus = "operational";

  switch (scenario) {
    case "normal_operation":
      temperature = baseTemp + jitter(3);
      vibration = 2.1 + jitter(0.5);
      loadPct = 72 + jitter(8);
      speedRatio = 0.88 + jitter(0.05);
      health = clamp(Math.max(82, machine.health_score) + jitter(0.7), 80, 98);
      defectRate = 0.012;
      nextStatus = "operational";
      break;

    case "high_production_load":
      temperature = baseTemp + 11 + jitter(3.5);
      vibration = 3.6 + jitter(0.7);
      loadPct = 97 + jitter(7);
      speedRatio = 1.02 + jitter(0.05);
      health = clamp(machine.health_score - 0.9 + jitter(0.6), 58, 94);
      defectRate = 0.028;
      nextStatus = temperature > tempWarn ? "warning" : "operational";
      break;

    case "low_production_demand":
      temperature = baseTemp - 10 + jitter(2.5);
      vibration = 1.2 + jitter(0.35);
      loadPct = 34 + jitter(10);
      speedRatio = 0.48 + jitter(0.12);
      runtime = round(intervalMinutes * (0.62 + rng() * 0.2), 1);
      downtime = round(intervalMinutes - runtime, 1);
      health = clamp(machine.health_score + 0.3 + jitter(0.5), 72, 97);
      defectRate = 0.008;
      nextStatus = loadPct < 30 ? "idle" : "operational";
      break;

    case "machine_overheating":
      temperature = tempCrit + 2 + Math.min(tickIndex * 0.8, 11) + jitter(2.4);
      vibration = 3.8 + jitter(0.8);
      loadPct = 92 + jitter(6);
      speedRatio = 0.82 + jitter(0.09);
      health = clamp(64 - tickIndex * 1.4 + jitter(1.2), 24, 72);
      defectRate = 0.055;
      nextStatus = temperature >= tempCrit ? "critical" : "warning";
      break;

    case "excessive_vibration":
      temperature = baseTemp + 8 + jitter(3.2);
      vibration = vibCrit + 0.4 + Math.min(tickIndex * 0.25, 2.8) + jitter(0.5);
      loadPct = 81 + jitter(8);
      speedRatio = 0.78 + jitter(0.1);
      health = clamp(62 - tickIndex * 1.6 + jitter(1.2), 20, 69);
      defectRate = 0.072;
      nextStatus = vibration >= vibCrit ? "critical" : "warning";
      break;

    case "machine_breakdown":
      temperature = baseTemp - 14 + jitter(4);
      vibration = 0.15 + jitter(0.08);
      loadPct = 0;
      speedRatio = 0;
      runtime = 0;
      downtime = intervalMinutes;
      health = clamp(Math.min(machine.health_score, 32) + jitter(1.0), 12, 36);
      defectRate = 0;
      nextStatus = "critical";
      break;

    case "recovery_after_maintenance": {
      const recoveryProgress = clamp(tickIndex / 10, 0, 1);
      temperature =
        baseTemp + (1 - recoveryProgress) * 10 + jitter(2.0);
      vibration =
        1.85 + (1 - recoveryProgress) * 1.4 + jitter(0.35);
      loadPct = 55 + recoveryProgress * 22 + jitter(4);
      speedRatio = 0.65 + recoveryProgress * 0.22 + jitter(0.04);
      health = clamp(72 + recoveryProgress * 22 + jitter(0.6), 70, 96);
      defectRate = 0.015 * (1 - recoveryProgress * 0.5);
      nextStatus = recoveryProgress < 0.3 ? "maintenance" : "operational";
      break;
    }
  }

  temperature = round(clamp(temperature, 20, 260), 2);
  vibration = round(clamp(vibration, 0.05, 16), 3);
  loadPct = round(clamp(loadPct, 0, 120), 2);
  const operatingSpeed = round(clamp(baseRpm * speedRatio, 0, baseRpm * 1.15), 0);
  health = round(clamp(health, 5, 100), 2);

  // Energy is proportional to rated power, load factor, and interval duration
  const energyHours = intervalMinutes / 60;
  const idleDraw = scenario === "machine_breakdown" ? 0.06 : 0.18;
  const loadFactor = loadPct / 100;
  const energyKwh = round(
    machine.rated_power_kw * (idleDraw + loadFactor * 0.85) * energyHours * (1 + jitter(0.04)),
    3
  );

  // Production output derived from machine ideal cycle time and runtime
  const idealUnits =
    runtime > 0 ? Math.floor((runtime * 60) / machine.ideal_cycle_time_sec) : 0;
  const efficiencyFactor =
    scenario === "machine_breakdown"
      ? 0
      : clamp((loadPct / 95) * (0.88 + rng() * 0.14), 0.2, 1.05);
  const productionOutput = Math.max(0, Math.round(idealUnits * efficiencyFactor));
  const defectCount =
    productionOutput > 0
      ? Math.min(
          productionOutput,
          Math.floor(productionOutput * (defectRate + rng() * 0.015))
        )
      : 0;

  const reading: MachineReading = {
    id: crypto.randomUUID(),
    organisation_id: machine.organisation_id,
    machine_id: machine.id,
    simulation_session_id: simulationSessionId,
    data_source: "demo_simulation",
    is_demo_data: true,
    temperature_c: temperature,
    vibration_mm_s: vibration,
    machine_load_pct: loadPct,
    operating_speed_rpm: operatingSpeed,
    runtime_minutes: runtime,
    health_score: health,
    energy_kwh: Math.max(0.05, energyKwh),
    production_output: productionOutput,
    defect_count: defectCount,
    downtime_minutes: downtime,
    recorded_at: recordedAt,
  };

  let alertCandidate: GeneratedTick["alertCandidate"];
  if (scenario === "machine_breakdown") {
    alertCandidate = {
      title: `${machine.machine_code} Unplanned Breakdown`,
      message: `${machine.name} halted unexpectedly (0 RPM, ${downtime} min downtime). Dispatch corrective maintenance immediately.`,
      severity: "critical",
      category: "equipment",
      metric_name: "operating_speed_rpm",
      metric_value: 0,
      threshold_value: 100,
    };
  } else if (temperature >= tempCrit) {
    alertCandidate = {
      title: `${machine.machine_code} Overheating Critical`,
      message: `Operating temperature reached ${temperature}°C (critical threshold: ${tempCrit}°C). Check coolant flow and thermal load.`,
      severity: "critical",
      category: "temperature",
      metric_name: "temperature_c",
      metric_value: temperature,
      threshold_value: tempCrit,
    };
  } else if (vibration >= vibCrit) {
    alertCandidate = {
      title: `${machine.machine_code} Excessive Vibration`,
      message: `RMS vibration reached ${vibration} mm/s (critical threshold: ${vibCrit} mm/s). Inspect bearings, coupling, and spindle alignment.`,
      severity: "critical",
      category: "vibration",
      metric_name: "vibration_mm_s",
      metric_value: vibration,
      threshold_value: vibCrit,
    };
  } else if (temperature >= tempWarn) {
    alertCandidate = {
      title: `${machine.machine_code} Elevated Temperature`,
      message: `Temperature at ${temperature}°C exceeded warning limit (${tempWarn}°C).`,
      severity: "high",
      category: "temperature",
      metric_name: "temperature_c",
      metric_value: temperature,
      threshold_value: tempWarn,
    };
  } else if (vibration >= vibWarn) {
    alertCandidate = {
      title: `${machine.machine_code} Vibration Warning`,
      message: `Vibration at ${vibration} mm/s exceeded warning limit (${vibWarn} mm/s).`,
      severity: "medium",
      category: "vibration",
      metric_name: "vibration_mm_s",
      metric_value: vibration,
      threshold_value: vibWarn,
    };
  }

  return { reading, nextStatus, alertCandidate };
}

/**
 * Explainable Rule-Based Predictive Maintenance Scorer (v1).
 * Always clearly flags synthetic/simulated data warnings.
 */
export function computePredictiveAssessment(params: {
  machine: Machine;
  category?: MachineCategory;
  recentReadings: MachineReading[];
}): Prediction {
  const { machine, category, recentReadings } = params;
  const tempWarn = category?.default_temp_warning ?? 70;
  const tempCrit = category?.default_temp_critical ?? 82;
  const vibWarn = category?.default_vibration_warning ?? 4.2;
  const vibCrit = category?.default_vibration_critical ?? 6.8;

  const sorted = [...recentReadings].sort(
    (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
  );
  const window = sorted.slice(0, 12);

  if (window.length === 0) {
    return {
      id: crypto.randomUUID(),
      organisation_id: machine.organisation_id,
      machine_id: machine.id,
      model_type: "rule_based_v1",
      health_score: machine.health_score,
      failure_risk_pct: round(100 - machine.health_score, 1),
      estimated_rul_hours: 480,
      estimated_downtime_hours: 1.5,
      priority: machine.health_score < 60 ? "high" : "low",
      anomalies: [],
      recommendation: "Collect more operational readings to refine health scoring.",
      explanation: "Baseline estimate derived from current asset health score.",
      is_simulated_data_warning: true,
      predicted_at: new Date().toISOString(),
    };
  }

  const avgTemp = window.reduce((s, r) => s + r.temperature_c, 0) / window.length;
  const avgVib = window.reduce((s, r) => s + r.vibration_mm_s, 0) / window.length;
  const avgLoad = window.reduce((s, r) => s + r.machine_load_pct, 0) / window.length;
  const avgHealth = window.reduce((s, r) => s + r.health_score, 0) / window.length;
  const totalDowntime = window.reduce((s, r) => s + r.downtime_minutes, 0);
  const totalOutput = window.reduce((s, r) => s + r.production_output, 0);
  const totalDefects = window.reduce((s, r) => s + r.defect_count, 0);
  const defectRatePct = totalOutput > 0 ? (totalDefects / totalOutput) * 100 : 0;

  let risk = 100 - avgHealth;
  const anomalies: string[] = [];

  if (avgTemp >= tempCrit) {
    risk += 24;
    anomalies.push(`Avg temperature ${avgTemp.toFixed(1)}°C ≥ critical ${tempCrit}°C`);
  } else if (avgTemp >= tempWarn) {
    risk += 12;
    anomalies.push(`Avg temperature ${avgTemp.toFixed(1)}°C above warning ${tempWarn}°C`);
  }

  if (avgVib >= vibCrit) {
    risk += 26;
    anomalies.push(`Avg vibration ${avgVib.toFixed(2)} mm/s ≥ critical ${vibCrit} mm/s`);
  } else if (avgVib >= vibWarn) {
    risk += 13;
    anomalies.push(`Avg vibration ${avgVib.toFixed(2)} mm/s above warning ${vibWarn} mm/s`);
  }

  if (avgLoad > 95) {
    risk += 10;
    anomalies.push(`Sustained high machine load (${avgLoad.toFixed(1)}%)`);
  }

  if (totalDowntime >= 30) {
    risk += 16;
    anomalies.push(`${totalDowntime.toFixed(0)} min recent unplanned downtime`);
  }

  if (defectRatePct >= 4.5) {
    risk += 9;
    anomalies.push(`Elevated scrap/defect rate (${defectRatePct.toFixed(1)}%)`);
  }

  const failureRisk = round(clamp(risk, 4, 98), 1);
  const computedHealth = round(clamp(100 - failureRisk * 0.85, 8, 99), 1);
  const rulHours = round(clamp((100 - failureRisk) * 8.5, 6, 900), 1);
  const estimatedDowntime = round(
    failureRisk >= 75 ? 8.5 : failureRisk >= 50 ? 4.2 : failureRisk >= 30 ? 2.0 : 0.8,
    1
  );

  let priority: Prediction["priority"] = "low";
  let recommendation = "Continue standard preventive maintenance schedule and weekly inspection.";

  if (failureRisk >= 75) {
    priority = "critical";
    recommendation =
      "Schedule immediate inspection and halt non-urgent production orders. Check spindle/bearing assemblies and coolant systems.";
  } else if (failureRisk >= 50) {
    priority = "high";
    recommendation =
      "Create a high-priority preventive maintenance work order within 48 hours. Balance load across adjacent machines.";
  } else if (failureRisk >= 30) {
    priority = "medium";
    recommendation =
      "Monitor vibration and thermal drift over the next two shifts; verify lubrication levels.";
  }

  const explanation =
    anomalies.length > 0
      ? `Rule-based engine flagged ${anomalies.length} indicator(s) across the last ${window.length} readings: ${anomalies.join("; ")}.`
      : `All monitored parameters across the last ${window.length} readings stayed within nominal operating bands (Temp ${avgTemp.toFixed(1)}°C, Vib ${avgVib.toFixed(2)} mm/s).`;

  return {
    id: crypto.randomUUID(),
    organisation_id: machine.organisation_id,
    machine_id: machine.id,
    model_type: "rule_based_v1",
    health_score: computedHealth,
    failure_risk_pct: failureRisk,
    estimated_rul_hours: rulHours,
    estimated_downtime_hours: estimatedDowntime,
    priority,
    anomalies,
    recommendation,
    explanation,
    is_simulated_data_warning: window.some((r) => r.is_demo_data),
    predicted_at: new Date().toISOString(),
  };
}

/**
 * Transparent OEE Calculation:
 *   Availability = Run Time / Planned Production Time
 *   Performance  = (Ideal Cycle Time * Total Units) / Run Time
 *   Quality      = Good Units / Total Units
 *   OEE          = Availability * Performance * Quality
 */
export function calculateOEE(params: {
  plannedMinutes: number;
  downtimeMinutes: number;
  idealCycleTimeSeconds: number;
  totalUnits: number;
  goodUnits: number;
}): OEEResult {
  const {
    plannedMinutes,
    downtimeMinutes,
    idealCycleTimeSeconds,
    totalUnits,
    goodUnits,
  } = params;

  const runTimeMinutes = Math.max(plannedMinutes - downtimeMinutes, 0);
  const availability =
    plannedMinutes > 0 ? clamp(runTimeMinutes / plannedMinutes, 0, 1) : 0;
  const performance =
    runTimeMinutes > 0
      ? clamp((idealCycleTimeSeconds * totalUnits) / 60 / runTimeMinutes, 0, 1)
      : 0;
  const quality =
    totalUnits > 0 ? clamp(goodUnits / totalUnits, 0, 1) : 0;

  return {
    availability_pct: round(availability * 100, 2),
    performance_pct: round(performance * 100, 2),
    quality_pct: round(quality * 100, 2),
    oee_pct: round(availability * performance * quality * 100, 2),
    planned_minutes: round(plannedMinutes, 1),
    run_time_minutes: round(runTimeMinutes, 1),
    downtime_minutes: round(downtimeMinutes, 1),
    total_units: totalUnits,
    good_units: goodUnits,
  };
}

export interface WhatIfInputs {
  demandChangePct: number; // e.g., +20
  capacityReductionPct: number; // e.g., 10
  additionalDowntimeHours: number; // e.g., 6
  maintenanceDelayDays: number; // e.g., 3
  energyIncreasePct: number; // e.g., 12
}

export interface WhatIfResult {
  baseline: {
    productionUnits: number;
    oeePct: number;
    downtimeHours: number;
    energyKwh: number;
    operationalCostInr: number;
  };
  projected: {
    productionUnits: number;
    oeePct: number;
    downtimeHours: number;
    energyKwh: number;
    operationalCostInr: number;
  };
  delta: {
    productionUnits: number;
    oeePct: number;
    downtimeHours: number;
    energyKwh: number;
    operationalCostInr: number;
  };
  insights: string[];
  disclaimer: string;
}

export function runWhatIfSimulation(
  baseline: WhatIfResult["baseline"],
  inputs: WhatIfInputs,
  settings: Pick<OrganisationSettings, "energy_cost_per_kwh" | "downtime_cost_per_hour">
): WhatIfResult {
  const demandMultiplier = 1 + inputs.demandChangePct / 100;
  const capacityFactor = clamp(1 - inputs.capacityReductionPct / 100, 0.2, 1.2);
  const maintenancePenaltyHours = inputs.maintenanceDelayDays * 1.4;
  const projectedDowntime = round(
    Math.max(0, baseline.downtimeHours + inputs.additionalDowntimeHours + maintenancePenaltyHours),
    1
  );

  // Effective production limited by reduced capacity and downtime drag
  const downtimeDrag = clamp(1 - (projectedDowntime - baseline.downtimeHours) / 160, 0.45, 1.1);
  const projectedProduction = Math.round(
    baseline.productionUnits * Math.min(demandMultiplier, capacityFactor * 1.12) * downtimeDrag
  );

  const loadStress = Math.max(0, (demandMultiplier - capacityFactor) * 14);
  const maintenanceRiskDrag = inputs.maintenanceDelayDays * 1.15;
  const projectedOee = round(
    clamp(
      baseline.oeePct * capacityFactor * downtimeDrag - loadStress * 0.4 - maintenanceRiskDrag,
      18,
      97
    ),
    2
  );

  const energyMultiplier =
    (1 + inputs.energyIncreasePct / 100) * (1 + Math.max(0, inputs.demandChangePct) * 0.0045);
  const projectedEnergy = round(baseline.energyKwh * energyMultiplier, 1);

  const extraEnergyCost = (projectedEnergy - baseline.energyKwh) * settings.energy_cost_per_kwh;
  const extraDowntimeCost = (projectedDowntime - baseline.downtimeHours) * settings.downtime_cost_per_hour;
  const overtimeCost =
    inputs.demandChangePct > 10 ? (inputs.demandChangePct - 10) * 1850 : 0;

  const projectedCost = round(
    baseline.operationalCostInr + extraEnergyCost + extraDowntimeCost + overtimeCost,
    0
  );

  const insights: string[] = [];
  if (inputs.demandChangePct > 10 && inputs.capacityReductionPct > 0) {
    insights.push(
      `Demand exceeds available capacity (${inputs.demandChangePct > 0 ? "+" : ""}${inputs.demandChangePct}% demand vs -${inputs.capacityReductionPct}% capacity). Expect backlog or overtime requirement.`
    );
  }
  if (inputs.maintenanceDelayDays >= 3) {
    insights.push(
      `Delaying preventive maintenance by ${inputs.maintenanceDelayDays} days adds an estimated ${maintenancePenaltyHours.toFixed(1)}h unplanned stoppage risk.`
    );
  }
  if (extraEnergyCost > 10000) {
    insights.push(
      `Energy cost rises by ₹${Math.round(extraEnergyCost).toLocaleString("en-IN")} at ₹${settings.energy_cost_per_kwh}/kWh tariff.`
    );
  }
  if (insights.length === 0) {
    insights.push(
      "Projected scenario stays within manageable operational margins relative to the current baseline."
    );
  }

  return {
    baseline,
    projected: {
      productionUnits: projectedProduction,
      oeePct: projectedOee,
      downtimeHours: projectedDowntime,
      energyKwh: projectedEnergy,
      operationalCostInr: projectedCost,
    },
    delta: {
      productionUnits: projectedProduction - baseline.productionUnits,
      oeePct: round(projectedOee - baseline.oeePct, 2),
      downtimeHours: round(projectedDowntime - baseline.downtimeHours, 1),
      energyKwh: round(projectedEnergy - baseline.energyKwh, 1),
      operationalCostInr: round(projectedCost - baseline.operationalCostInr, 0),
    },
    insights,
    disclaimer:
      "ESTIMATED SCENARIO OUTPUT: Values are modeled projections derived from current demo baseline parameters, not actual factory measurements.",
  };
}
