import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/auth";
import { getStore, ensureStoreReady } from "@/lib/db";

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const organisations = store.organisations.map((o) => {
    const sub = store.subscriptions.find((s) => s.organisation_id === o.id);
    const machineCount = store.machines.filter((m) => m.organisation_id === o.id).length;
    const memberCount = store.organisation_members.filter((m) => m.organisation_id === o.id).length;
    return {
      ...o,
      plan_code: sub?.plan_code ?? "starter",
      subscription_status: sub?.status ?? "trialing",
      billing_mode: sub?.mode ?? "demo_test",
      machine_count: machineCount,
      member_count: memberCount,
    };
  });

  const users = store.profiles.map((p) => {
    const mem = store.organisation_members.find((m) => m.user_id === p.id);
    const org = store.organisations.find((o) => o.id === (mem?.organisation_id ?? p.default_organisation_id));
    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      job_title: p.job_title,
      organisation_name: org?.name ?? "—",
      role_code: p.is_platform_admin ? "platform_super_admin" : mem?.role_code ?? "viewer",
      is_platform_admin: p.is_platform_admin,
      created_at: p.created_at,
    };
  });

  const subscriptions = store.subscriptions.map((s) => ({
    ...s,
    organisation_name:
      store.organisations.find((o) => o.id === s.organisation_id)?.name ?? "—",
    plan: store.subscription_plans.find((p) => p.code === s.plan_code) ?? null,
  }));

  return NextResponse.json({
    organisations,
    users,
    subscriptions,
    plans: store.subscription_plans,
    systemLogs: store.audit_logs.slice(0, 80),
    demoRequests: store.demo_requests,
  });
}
