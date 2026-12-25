import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";

const changeSchema = z.object({
  plan_code: z.enum(["starter", "professional", "enterprise"]),
  billing_cycle: z.enum(["monthly", "annual"]).default("monthly"),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const subscription = store.subscriptions.find((s) => s.organisation_id === orgId);
  const currentPlan = store.subscription_plans.find((p) => p.code === subscription?.plan_code);

  return NextResponse.json({
    plans: store.subscription_plans,
    subscription,
    currentPlan,
    usage: {
      machines: scopeByOrg(store.machines, orgId).length,
      users: scopeByOrg(store.organisation_members, orgId).length,
      reportsThisMonth: scopeByOrg(store.reports, orgId).length,
    },
    billingModeNotice:
      "Subscription billing runs in DEMO / TEST mode. No real payment is processed; Razorpay and Stripe webhook adapters are prepared for live activation.",
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["organisation_owner"]);
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = changeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription selection." }, { status: 400 });
  }

  const store = await ensureStoreReady();
  const orgId = auth.session.organisationId;
  const plan = store.subscription_plans.find((p) => p.code === parsed.data.plan_code);
  if (!plan) {
    return NextResponse.json({ error: "Plan not found." }, { status: 404 });
  }

  let sub = store.subscriptions.find((s) => s.organisation_id === orgId);
  const now = new Date();
  const periodDays = parsed.data.billing_cycle === "annual" ? 365 : 30;
  if (!sub) {
    sub = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      organisation_id: orgId,
      plan_id: plan.id,
      plan_code: plan.code,
      status: "active",
      billing_cycle: parsed.data.billing_cycle,
      mode: "demo_test",
      current_period_start: now.toISOString(),
      current_period_end: new Date(now.getTime() + periodDays * 86400 * 1000).toISOString(),
      updated_at: now.toISOString(),
    };
    store.subscriptions.push(sub);
  } else {
    sub.plan_id = plan.id;
    sub.plan_code = plan.code;
    sub.billing_cycle = parsed.data.billing_cycle;
    sub.status = "active";
    sub.mode = "demo_test";
    sub.current_period_end = new Date(now.getTime() + periodDays * 86400 * 1000).toISOString();
    sub.updated_at = now.toISOString();
  }

  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "subscription.plan_changed_demo",
    entity_type: "subscription",
    entity_id: sub.id,
    details: { plan_code: plan.code, billing_cycle: sub.billing_cycle, mode: "demo_test" },
  });
  saveStore(store);
  await flushStore();

  return NextResponse.json({ subscription: sub, plan });
}
