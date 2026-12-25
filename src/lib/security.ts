import crypto from "crypto";
import type { RoleCode, SessionPayload } from "./types";

const EPHEMERAL_SECRET = crypto
  .createHash("sha256")
  .update(process.env.MACHINEIQ_SESSION_SECRET || "machineiq-local-dev-signing-key-2026-change-in-prod")
  .digest("hex");

export const SESSION_COOKIE_NAME = "miq_session";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, keyBuf.length);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", EPHEMERAL_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", EPHEMERAL_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const ROLE_HIERARCHY: Record<RoleCode, number> = {
  platform_super_admin: 100,
  organisation_owner: 90,
  organisation_admin: 80,
  operations_manager: 70,
  production_manager: 60,
  maintenance_manager: 60,
  operator: 40,
  viewer: 20,
};

export function hasAllowedRole(
  session: SessionPayload,
  allowedRoles: RoleCode[]
): boolean {
  if (session.isPlatformAdmin || session.roleCode === "platform_super_admin") {
    return true;
  }
  return allowedRoles.includes(session.roleCode);
}

export function canWriteOperations(session: SessionPayload): boolean {
  return hasAllowedRole(session, [
    "organisation_owner",
    "organisation_admin",
    "operations_manager",
    "production_manager",
    "maintenance_manager",
    "operator",
  ]);
}

export function canManageOrg(session: SessionPayload): boolean {
  return hasAllowedRole(session, ["organisation_owner", "organisation_admin"]);
}

export function sanitizeCsvValue(value: unknown): string {
  const s = String(value ?? "");
  // Prevent CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
