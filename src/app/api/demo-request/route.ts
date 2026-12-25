import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore, saveStore, ensureStoreReady, flushStore } from "@/lib/db";

const demoRequestSchema = z.object({
  full_name: z.string().min(2).max(100),
  work_email: z.string().email(),
  company_name: z.string().min(2).max(140),
  industry: z.string().min(2).max(120),
  machine_count_range: z.string().min(1).max(40),
  phone: z.string().max(30).optional(),
  message: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = demoRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all required fields." },
        { status: 400 }
      );
    }

    const store = await ensureStoreReady();
    const reqRecord = {
      id: `dr-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "new" as const,
      created_at: new Date().toISOString(),
    };
    store.demo_requests.unshift(reqRecord);
    saveStore(store);
  await flushStore();

    return NextResponse.json({ request: reqRecord }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
