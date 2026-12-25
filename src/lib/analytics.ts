import { getStore, scopeByOrg } from "./db";
import { calculateOEE } from "./simulation";

export function getOrganisationDashboardData(
  organisationId: string,
  departmentId?: string
) {
  const store = getStore();
  const org = store.organisations.find((o) => o.id === organisationId);
  const departments = scopeByOrg(store.departments, organisationId);
  const lines = scopeByOrg(store.production_lines, organisationId);
  const categories = store.machine_categories;

  const allMachines = scopeByOrg(store.machines, organisationId);
  const machines = departmentId
    ? allMachines.filter((m) => m.department_id === departmentId)
    : allMachines;
  const machineIdSet = new Set(machines.map((m) => m.id));

  const readings = scopeByOrg(store.machine_readings, organisationId).filter((r) =>
    machineIdSet.has(r.machine_id)
  );
  const orders = scopeByOrg(store.production_orders, organisationId).filter((o) =>
    departmentId ? o.department_id === departmentId : true
  );
  const workOrders = scopeByOrg(store.maintenance_work_orders, organisationId).filter((w) =>
    machineIdSet.has(w.machine_id)
  );
  const energyReadings = scopeByOrg(store.energy_readings, organisationId).filter((e) =>
    departmentId ? e.department_id === departmentId : true
  );
  const inspections = scopeByOrg(store.quality_inspections, organisationId).filter((q) =>
    departmentId ? q.department_id === departmentId : true
  );
  const alerts = scopeByOrg(store.alerts, organisationId).filter((a) =>
    departmentId ? a.department_id === departmentId || !a.department_id : true
  );
  const predictions = scopeByOrg(store.predictions, organisationId).filter((p) =>
    machineIdSet.has(p.machine_id)
  );
  const auditLogs = scopeByOrg(store.audit_logs, organisationId).slice(0, 12);
  const notifications = scopeByOrg(store.notifications, organisationId);
  const subscription = store.subscriptions.find(
    (s) => s.organisation_id === organisationId
  );
  const plan = store.subscription_plans.find((p) => p.code === subscription?.plan_code);

  const totalMachines = machines.length;
  const activeMachines = machines.filter(
    (m) => m.status === "operational" || m.status === "warning"
  ).length;
  const idleMachines = machines.filter((m) => m.status === "idle").length;
  const maintenanceMachines = machines.filter(
    (m) => m.status === "maintenance" || m.status === "critical"
  ).length;

  const totalProduction = orders.reduce((s, o) => s + o.actual_quantity, 0);
  const totalTarget = orders.reduce((s, o) => s + o.target_quantity, 0);
  const productionEfficiency =
    totalTarget > 0 ? Math.min(100, Number(((totalProduction / totalTarget) * 100).toFixed(1))) : 0;

  const totalDowntimeMinutes = readings.reduce((s, r) => s + r.downtime_minutes, 0);
  const totalRuntimeMinutes = readings.reduce((s, r) => s + r.runtime_minutes, 0);
  const totalUnitsFromReadings = readings.reduce((s, r) => s + r.production_output, 0);
  const totalDefectsFromReadings = readings.reduce((s, r) => s + r.defect_count, 0);

  const avgCycleSec =
    machines.length > 0
      ? machines.reduce((s, m) => s + m.ideal_cycle_time_sec, 0) / machines.length
      : 28;

  const oee = calculateOEE({
    plannedMinutes: totalRuntimeMinutes + totalDowntimeMinutes,
    downtimeMinutes: totalDowntimeMinutes,
    idealCycleTimeSeconds: avgCycleSec,
    totalUnits: totalUnitsFromReadings,
    goodUnits: Math.max(0, totalUnitsFromReadings - totalDefectsFromReadings),
  });

  const totalEnergyKwh = Number(
    energyReadings.reduce((s, e) => s + e.energy_kwh, 0).toFixed(1)
  );
  const totalEnergyCost = Number(
    energyReadings.reduce((s, e) => s + e.cost_inr, 0).toFixed(0)
  );

  // Machine-wise OEE & latest reading snapshot
  const machinePerformance = machines.map((m) => {
    const mReadings = readings
      .filter((r) => r.machine_id === m.id)
      .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
    const latest = mReadings[mReadings.length - 1];
    const mRun = mReadings.reduce((s, r) => s + r.runtime_minutes, 0);
    const mDown = mReadings.reduce((s, r) => s + r.downtime_minutes, 0);
    const mOut = mReadings.reduce((s, r) => s + r.production_output, 0);
    const mDef = mReadings.reduce((s, r) => s + r.defect_count, 0);
    const mEnergy = energyReadings
      .filter((e) => e.machine_id === m.id)
      .reduce((s, e) => s + e.energy_kwh, 0);
    const mOee = calculateOEE({
      plannedMinutes: mRun + mDown,
      downtimeMinutes: mDown,
      idealCycleTimeSeconds: m.ideal_cycle_time_sec,
      totalUnits: mOut,
      goodUnits: Math.max(0, mOut - mDef),
    });
    const pred = predictions.find((p) => p.machine_id === m.id);
    const dept = departments.find((d) => d.id === m.department_id);
    const line = lines.find((l) => l.id === m.production_line_id);
    const cat = categories.find((c) => c.id === m.category_id);

    return {
      machine: m,
      departmentName: dept?.name ?? "—",
      lineName: line?.name ?? "—",
      categoryName: cat?.name ?? "—",
      latestReading: latest ?? null,
      oee: mOee,
      energyKwh: Number(mEnergy.toFixed(1)),
      prediction: pred ?? null,
    };
  });

  // Time-bucketed production & energy trend (12 buckets)
  const bucketMap = new Map<
    string,
    { label: string; production: number; defects: number; energy: number; downtime: number; ts: number }
  >();
  for (const r of readings) {
    const dt = new Date(r.recorded_at);
    const key = `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}:00`;
    const curr = bucketMap.get(key) ?? {
      label: key,
      production: 0,
      defects: 0,
      energy: 0,
      downtime: 0,
      ts: dt.getTime(),
    };
    curr.production += r.production_output;
    curr.defects += r.defect_count;
    curr.energy += r.energy_kwh;
    curr.downtime += r.downtime_minutes;
    bucketMap.set(key, curr);
  }
  const productionTrend = Array.from(bucketMap.values())
    .sort((a, b) => a.ts - b.ts)
    .slice(-12)
    .map((b) => ({
      label: b.label,
      production: Math.round(b.production),
      defects: Math.round(b.defects),
      energy: Number(b.energy.toFixed(1)),
      downtime: Math.round(b.downtime),
    }));

  // Department-wise breakdown
  const departmentStats = departments.map((d) => {
    const dEnergy = energyReadings
      .filter((e) => e.department_id === d.id)
      .reduce((s, e) => s + e.energy_kwh, 0);
    const dOrders = orders.filter((o) => o.department_id === d.id);
    const dActual = dOrders.reduce((s, o) => s + o.actual_quantity, 0);
    const dTarget = dOrders.reduce((s, o) => s + o.target_quantity, 0);
    const dMachines = machinePerformance.filter((mp) => mp.machine.department_id === d.id);
    const avgOee =
      dMachines.length > 0
        ? dMachines.reduce((s, mp) => s + mp.oee.oee_pct, 0) / dMachines.length
        : 0;
    return {
      departmentId: d.id,
      departmentName: d.name,
      code: d.code,
      machineCount: dMachines.length,
      productionActual: dActual,
      productionTarget: dTarget,
      energyKwh: Number(dEnergy.toFixed(1)),
      energyBudgetKwh: d.energy_budget_kwh,
      oeePct: Number(avgOee.toFixed(1)),
    };
  });

  // Production line OEE
  const lineStats = lines.map((l) => {
    const lMachines = machinePerformance.filter((mp) => mp.machine.production_line_id === l.id);
    const avgOee =
      lMachines.length > 0
        ? lMachines.reduce((s, mp) => s + mp.oee.oee_pct, 0) / lMachines.length
        : 0;
    const avgAvail =
      lMachines.length > 0
        ? lMachines.reduce((s, mp) => s + mp.oee.availability_pct, 0) / lMachines.length
        : 0;
    const avgPerf =
      lMachines.length > 0
        ? lMachines.reduce((s, mp) => s + mp.oee.performance_pct, 0) / lMachines.length
        : 0;
    const avgQual =
      lMachines.length > 0
        ? lMachines.reduce((s, mp) => s + mp.oee.quality_pct, 0) / lMachines.length
        : 0;
    return {
      id: l.id,
      code: l.code,
      name: l.name,
      machineCount: lMachines.length,
      oeePct: Number(avgOee.toFixed(1)),
      availabilityPct: Number(avgAvail.toFixed(1)),
      performancePct: Number(avgPerf.toFixed(1)),
      qualityPct: Number(avgQual.toFixed(1)),
    };
  });

  const activeAlerts = alerts.filter((a) => a.status !== "resolved");
  const openWorkOrders = workOrders.filter((w) => w.status !== "completed");
  const totalSampled = inspections.reduce((s, q) => s + q.sample_size, 0);
  const totalRejected = inspections.reduce((s, q) => s + q.rejected_quantity, 0);
  const rejectionRatePct =
    totalSampled > 0 ? Number(((totalRejected / totalSampled) * 100).toFixed(2)) : 0;

  return {
    organisation: org,
    isDemoMode: true,
    kpis: {
      totalMachines,
      activeMachines,
      idleMachines,
      maintenanceMachines,
      totalProduction,
      totalTarget,
      productionEfficiency,
      oee,
      totalDowntimeHours: Number((totalDowntimeMinutes / 60).toFixed(1)),
      maintenanceAlerts: activeAlerts.length,
      criticalAlerts: activeAlerts.filter((a) => a.severity === "critical").length,
      openWorkOrders: openWorkOrders.length,
      energyKwh: totalEnergyKwh,
      energyCostInr: totalEnergyCost,
      rejectionRatePct,
    },
    productionTrend,
    machinePerformance,
    departmentStats,
    lineStats,
    departments,
    lines,
    categories,
    orders,
    workOrders,
    inspections,
    energyReadings,
    alerts,
    notifications,
    unreadNotifications: notifications.filter((n) => !n.is_read).length,
    predictions,
    auditLogs,
    subscription,
    plan,
    baselineForWhatIf: {
      productionUnits: Math.max(totalProduction, 2400),
      oeePct: oee.oee_pct > 0 ? oee.oee_pct : 78.5,
      downtimeHours: Number(Math.max(totalDowntimeMinutes / 60, 8).toFixed(1)),
      energyKwh: Math.max(totalEnergyKwh, 1200),
      operationalCostInr: Math.round(
        totalEnergyCost + (totalDowntimeMinutes / 60) * (org?.settings.downtime_cost_per_hour ?? 4500) + 185000
      ),
    },
  };
}
