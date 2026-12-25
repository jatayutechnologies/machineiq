import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getStore, scopeByOrg, ensureStoreReady } from "@/lib/db";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const org = store.organisations.find((o) => o.id === orgId);
  const readings = scopeByOrg(store.energy_readings, orgId).sort(
    (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
  );
  const departments = scopeByOrg(store.departments, orgId);
  const machines = scopeByOrg(store.machines, orgId);

  const byDepartment = departments.map((d) => {
    const items = readings.filter((r) => r.department_id === d.id);
    const kwh = items.reduce((s, r) => s + r.energy_kwh, 0);
    const cost = items.reduce((s, r) => s + r.cost_inr, 0);
    const abnormalCount = items.filter((r) => r.is_abnormal).length;
    return {
      department_id: d.id,
      department_name: d.name,
      energy_kwh: Number(kwh.toFixed(1)),
      cost_inr: Number(cost.toFixed(0)),
      budget_kwh: d.energy_budget_kwh,
      abnormal_count: abnormalCount,
    };
  });

  const byMachine = machines.map((m) => {
    const items = readings.filter((r) => r.machine_id === m.id);
    const kwh = items.reduce((s, r) => s + r.energy_kwh, 0);
    const peakKw = items.reduce((mx, r) => Math.max(mx, r.peak_demand_kw), 0);
    const avgPf =
      items.length > 0 ? items.reduce((s, r) => s + r.power_factor, 0) / items.length : 0.92;
    return {
      machine_id: m.id,
      machine_code: m.machine_code,
      machine_name: m.name,
      rated_power_kw: m.rated_power_kw,
      energy_kwh: Number(kwh.toFixed(1)),
      peak_kw: Number(peakKw.toFixed(1)),
      avg_power_factor: Number(avgPf.toFixed(2)),
      cost_inr: Number((kwh * (org?.settings.energy_cost_per_kwh ?? 8.5)).toFixed(0)),
      has_anomaly: items.some((r) => r.is_abnormal),
    };
  });

  const totalKwh = readings.reduce((s, r) => s + r.energy_kwh, 0);
  const totalCost = readings.reduce((s, r) => s + r.cost_inr, 0);
  const abnormalEvents = readings.filter((r) => r.is_abnormal);

  return NextResponse.json({
    tariff_inr_per_kwh: org?.settings.energy_cost_per_kwh ?? 8.5,
    total_kwh: Number(totalKwh.toFixed(1)),
    total_cost_inr: Number(totalCost.toFixed(0)),
    abnormal_count: abnormalEvents.length,
    byDepartment,
    byMachine,
    trend: readings.slice(-24).map((r) => ({
      label: r.recorded_at.slice(11, 16),
      energy_kwh: Number(r.energy_kwh.toFixed(2)),
      peak_demand_kw: r.peak_demand_kw,
      is_abnormal: r.is_abnormal,
    })),
    abnormalEvents: abnormalEvents.slice(-10).reverse().map((e) => ({
      ...e,
      machine_code: machines.find((m) => m.id === e.machine_id)?.machine_code ?? "—",
    })),
  });
}
