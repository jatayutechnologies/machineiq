import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getStore, recordAudit, saveStore } from "./db";
import {
  SESSION_COOKIE_NAME,
  hasAllowedRole,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./security";
import type { RoleCode, SessionPayload } from "./types";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireSession(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Authentication required. Please sign in to continue." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export async function requireRole(allowedRoles: RoleCode[]): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const res = await requireSession();
  if (res.error) return res;
  if (!hasAllowedRole(res.session, allowedRoles)) {
    return {
      error: NextResponse.json(
        { error: "Insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }
  return res;
}

export async function requirePlatformAdmin() {
  const res = await requireSession();
  if (res.error) return res;
  if (!res.session.isPlatformAdmin && res.session.roleCode !== "platform_super_admin") {
    return {
      error: NextResponse.json(
        { error: "Platform Super Admin privileges required." },
        { status: 403 }
      ),
    };
  }
  return res;
}

export function buildSessionCookie(payload: Omit<SessionPayload, "exp">) {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_DURATION_MS,
  };
  const token = signSessionToken(fullPayload);
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")),
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  };
}

export function authenticateUser(email: string, password: string): {
  session?: Omit<SessionPayload, "exp">;
  error?: string;
} {
  const store = getStore();
  const normalized = email.trim().toLowerCase();
  const profile = store.profiles.find((p) => p.email.toLowerCase() === normalized);

  if (!profile || !verifyPassword(password, profile.password_hash)) {
    return { error: "Invalid email or password." };
  }

  const membership = store.organisation_members.find(
    (m) => m.user_id === profile.id && m.status === "active"
  );
  const orgId = membership?.organisation_id ?? profile.default_organisation_id;
  const org = store.organisations.find((o) => o.id === orgId);

  if (!org) {
    return { error: "No active organisation membership found for this account." };
  }

  const roleCode: RoleCode = profile.is_platform_admin
    ? "platform_super_admin"
    : membership?.role_code ?? "viewer";

  recordAudit(store, {
    organisation_id: org.id,
    user_id: profile.id,
    user_email: profile.email,
    action: "auth.login",
    entity_type: "profile",
    entity_id: profile.id,
    details: { role: roleCode, demo_mode: true },
  });
  saveStore(store);

  return {
    session: {
      userId: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      organisationId: org.id,
      organisationName: org.name,
      roleCode,
      isPlatformAdmin: profile.is_platform_admin,
    },
  };
}

export function registerOrganisationAccount(params: {
  fullName: string;
  email: string;
  password: string;
  organisationName: string;
  industry: string;
  city?: string;
}): { session?: Omit<SessionPayload, "exp">; error?: string } {
  const store = getStore();
  const normalized = params.email.trim().toLowerCase();

  if (store.profiles.some((p) => p.email.toLowerCase() === normalized)) {
    return { error: "An account with this email already exists." };
  }

  const now = new Date().toISOString();
  const orgId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const slugBase = params.organisationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${slugBase}-${orgId.slice(0, 6)}`;

  const ownerRole = store.roles.find((r) => r.code === "organisation_owner")!;
  const starterPlan = store.subscription_plans.find((p) => p.code === "starter")!;

  store.organisations.push({
    id: orgId,
    slug,
    name: params.organisationName.trim(),
    industry: params.industry,
    city: params.city?.trim() || "Pune",
    country: "India",
    timezone: "Asia/Kolkata",
    currency: "INR",
    contact_email: normalized,
    is_demo: true,
    settings: {
      oee_target: 85,
      energy_cost_per_kwh: 8.5,
      shift_hours: 8,
      downtime_cost_per_hour: 4500,
      availability_target: 90,
      performance_target: 95,
      quality_target: 99,
      temp_warning_c: 70,
      temp_critical_c: 82,
      vibration_warning_mm_s: 4.2,
      vibration_critical_mm_s: 6.8,
    },
    created_at: now,
    updated_at: now,
  });

  store.profiles.push({
    id: userId,
    email: normalized,
    full_name: params.fullName.trim(),
    job_title: "Organisation Owner",
    password_hash: hashPassword(params.password),
    default_organisation_id: orgId,
    is_platform_admin: false,
    theme_preference: "light",
    created_at: now,
    updated_at: now,
  });

  store.organisation_members.push({
    id: crypto.randomUUID(),
    organisation_id: orgId,
    user_id: userId,
    role_id: ownerRole.id,
    role_code: "organisation_owner",
    status: "active",
    joined_at: now,
    created_at: now,
  });

  // Provision starter department and line so new org is immediately usable
  const deptId = crypto.randomUUID();
  store.departments.push({
    id: deptId,
    organisation_id: orgId,
    code: "OPS",
    name: "Primary Production",
    description: "Default shop-floor operations department",
    target_oee: 85,
    energy_budget_kwh: 10000,
    created_at: now,
  });

  store.production_lines.push({
    id: crypto.randomUUID(),
    organisation_id: orgId,
    department_id: deptId,
    code: "LINE-1",
    name: "Production Line 1",
    shift_pattern: "2-Shift (8h)",
    rated_capacity_per_hour: 60,
    status: "active",
    created_at: now,
  });

  store.subscriptions.push({
    id: crypto.randomUUID(),
    organisation_id: orgId,
    plan_id: starterPlan.id,
    plan_code: "starter",
    status: "trialing",
    billing_cycle: "monthly",
    mode: "demo_test",
    current_period_start: now,
    current_period_end: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
    updated_at: now,
  });

  store.integration_sources.push({
    id: crypto.randomUUID(),
    organisation_id: orgId,
    name: "MachineIQ Synthetic Telemetry Engine",
    protocol: "demo_simulator",
    status: "active_demo",
    last_sync_at: now,
    notes: "Demo simulator ready for synthetic machine telemetry.",
    created_at: now,
  });

  recordAudit(store, {
    organisation_id: orgId,
    user_id: userId,
    user_email: normalized,
    action: "organisation.registered",
    entity_type: "organisation",
    entity_id: orgId,
    details: { name: params.organisationName, industry: params.industry },
  });

  saveStore(store);

  return {
    session: {
      userId,
      email: normalized,
      fullName: params.fullName.trim(),
      organisationId: orgId,
      organisationName: params.organisationName.trim(),
      roleCode: "organisation_owner",
      isPlatformAdmin: false,
    },
  };
}
