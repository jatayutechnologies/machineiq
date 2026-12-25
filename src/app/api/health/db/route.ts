import { NextResponse } from "next/server";
import { checkMySQLHealth } from "@/lib/mysql";

export async function GET() {
  const health = await checkMySQLHealth();
  return NextResponse.json(health, { status: health.connected ? 200 : 503 });
}
