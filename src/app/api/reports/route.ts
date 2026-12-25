import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { getStore, recordAudit, saveStore, scopeByOrg, ensureStoreReady, flushStore } from "@/lib/db";
import {
  buildReportData,
  generateCsvBuffer,
  generateExcelBuffer,
  generatePdfBuffer,
  type ReportCategory,
} from "@/lib/reports";

const reportSchema = z.object({
  category: z.enum([
    "production",
    "machine_performance",
    "maintenance",
    "energy",
    "quality",
    "oee",
    "downtime",
  ]),
  format: z.enum(["pdf", "csv", "xlsx"]),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const store = await ensureStoreReady();
  const reports = scopeByOrg(store.reports, auth.session.organisationId).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return NextResponse.json({ reports });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report format or category." }, { status: 400 });
  }

  const orgId = auth.session.organisationId;
  await ensureStoreReady();
  const report = buildReportData(orgId, parsed.data.category as ReportCategory);
  let buffer: Buffer;
  let contentType: string;
  const ext = parsed.data.format;

  if (ext === "csv") {
    buffer = generateCsvBuffer(report);
    contentType = "text/csv; charset=utf-8";
  } else if (ext === "xlsx") {
    buffer = await generateExcelBuffer(report);
    contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  } else {
    buffer = await generatePdfBuffer(report);
    contentType = "application/pdf";
  }

  const store = await ensureStoreReady();
  const filename = `machineiq-${parsed.data.category}-${new Date().toISOString().slice(0, 10)}.${ext}`;

  store.reports.unshift({
    id: `rep-${crypto.randomUUID().slice(0, 8)}`,
    organisation_id: orgId,
    created_by: auth.session.userId,
    name: `${report.title} (${ext.toUpperCase()})`,
    category: parsed.data.category,
    format: ext,
    row_count: report.rows.length,
    file_size_bytes: buffer.length,
    is_demo_data: true,
    created_at: new Date().toISOString(),
  });

  recordAudit(store, {
    organisation_id: orgId,
    user_id: auth.session.userId,
    user_email: auth.session.email,
    action: "report.exported",
    entity_type: "report",
    details: { category: parsed.data.category, format: ext, rows: report.rows.length },
  });
  saveStore(store);
  await flushStore();

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(buffer.length),
    },
  });
}
