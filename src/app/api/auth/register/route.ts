import { ensureStoreReady, flushStore } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildSessionCookie, registerOrganisationAccount } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  organisationName: z.string().min(2).max(140),
  industry: z.string().min(2).max(120),
  city: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    await ensureStoreReady();
    const result = registerOrganisationAccount(parsed.data);
    await flushStore();
    if (result.error || !result.session) {
      return NextResponse.json(
        { error: result.error ?? "Registration failed." },
        { status: 409 }
      );
    }

    const res = NextResponse.json({ user: result.session }, { status: 201 });
    res.cookies.set(buildSessionCookie(result.session));
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
