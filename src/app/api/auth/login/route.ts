import { ensureStoreReady, flushStore } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateUser, buildSessionCookie } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    await ensureStoreReady();
    const result = authenticateUser(parsed.data.email, parsed.data.password);
    await flushStore();
    if (result.error || !result.session) {
      return NextResponse.json(
        { error: result.error ?? "Authentication failed." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      user: result.session,
      mode: "demo_persistent_store",
    });
    res.cookies.set(buildSessionCookie(result.session));
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
