import { ensureStoreReady } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getOrganisationDashboardData } from "@/lib/analytics";

export async function GET(request: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const departmentId = request.nextUrl.searchParams.get("departmentId") || undefined;
  await ensureStoreReady();
  const data = getOrganisationDashboardData(auth.session.organisationId, departmentId);
  return NextResponse.json(data);
}
