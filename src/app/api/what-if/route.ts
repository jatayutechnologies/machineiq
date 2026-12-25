import { ensureStoreReady } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { getOrganisationDashboardData } from "@/lib/analytics";
import { runWhatIfSimulation } from "@/lib/simulation";

const schema = z.object({
  demandChangePct: z.number().min(-50).max(100),
  capacityReductionPct: z.number().min(0).max(60),
  additionalDowntimeHours: z.number().min(0).max(80),
  maintenanceDelayDays: z.number().min(0).max(30),
  energyIncreasePct: z.number().min(-20).max(100),
});

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = schema.safeParse({
    demandChangePct: Number(body.demandChangePct ?? 0),
    capacityReductionPct: Number(body.capacityReductionPct ?? 0),
    additionalDowntimeHours: Number(body.additionalDowntimeHours ?? 0),
    maintenanceDelayDays: Number(body.maintenanceDelayDays ?? 0),
    energyIncreasePct: Number(body.energyIncreasePct ?? 0),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scenario inputs." }, { status: 400 });
  }

  await ensureStoreReady();
  const dash = getOrganisationDashboardData(auth.session.organisationId);
  const result = runWhatIfSimulation(dash.baselineForWhatIf, parsed.data, {
    energy_cost_per_kwh: dash.organisation?.settings.energy_cost_per_kwh ?? 8.5,
    downtime_cost_per_hour: dash.organisation?.settings.downtime_cost_per_hour ?? 4500,
  });

  return NextResponse.json(result);
}
