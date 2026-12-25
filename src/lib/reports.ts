import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getStore, scopeByOrg } from "./db";
import { getOrganisationDashboardData } from "./analytics";
import { sanitizeCsvValue } from "./security";

export type ReportCategory =
  | "production"
  | "machine_performance"
  | "maintenance"
  | "energy"
  | "quality"
  | "oee"
  | "downtime";

export interface TabularReport {
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
}

export function buildReportData(
  organisationId: string,
  category: ReportCategory
): TabularReport {
  const store = getStore();
  const org = store.organisations.find((o) => o.id === organisationId);
  const orgName = org?.name ?? "Organisation";
  const dash = getOrganisationDashboardData(organisationId);

  switch (category) {
    case "production": {
      const orders = scopeByOrg(store.production_orders, organisationId);
      return {
        title: "Production Orders Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["Order #", "Product", "SKU", "Shift", "Target Qty", "Actual Qty", "Rejected", "Status"],
        rows: orders.map((o) => [
          o.order_number,
          o.product_name,
          o.product_sku,
          o.shift_name,
          o.target_quantity,
          o.actual_quantity,
          o.rejected_quantity,
          o.status,
        ]),
      };
    }

    case "machine_performance": {
      return {
        title: "Machine Performance & Health Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["Code", "Machine Name", "Department", "Status", "Health %", "Temp (C)", "Vib (mm/s)", "Load %", "OEE %"],
        rows: dash.machinePerformance.map((mp) => [
          mp.machine.machine_code,
          mp.machine.name,
          mp.departmentName,
          mp.machine.status,
          mp.machine.health_score,
          mp.latestReading?.temperature_c ?? 0,
          mp.latestReading?.vibration_mm_s ?? 0,
          mp.latestReading?.machine_load_pct ?? 0,
          mp.oee.oee_pct,
        ]),
      };
    }

    case "maintenance": {
      const wos = scopeByOrg(store.maintenance_work_orders, organisationId);
      const machines = scopeByOrg(store.machines, organisationId);
      return {
        title: "Maintenance Work Orders Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["WO #", "Machine", "Title", "Type", "Priority", "Status", "Scheduled", "Est Cost (INR)", "Actual Cost (INR)"],
        rows: wos.map((w) => [
          w.work_order_number,
          machines.find((m) => m.id === w.machine_id)?.machine_code ?? "—",
          w.title,
          w.maintenance_type,
          w.priority,
          w.status,
          w.scheduled_date,
          w.estimated_cost_inr,
          w.actual_cost_inr,
        ]),
      };
    }

    case "energy": {
      const energy = scopeByOrg(store.energy_readings, organisationId);
      const machines = scopeByOrg(store.machines, organisationId);
      const depts = scopeByOrg(store.departments, organisationId);
      return {
        title: "Energy Consumption Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["Timestamp", "Department", "Machine", "Energy (kWh)", "Peak (kW)", "Power Factor", "Cost (INR)", "Abnormal"],
        rows: energy.slice(0, 80).map((e) => [
          e.recorded_at.slice(0, 16).replace("T", " "),
          depts.find((d) => d.id === e.department_id)?.name ?? "—",
          machines.find((m) => m.id === e.machine_id)?.machine_code ?? "—",
          e.energy_kwh,
          e.peak_demand_kw,
          e.power_factor,
          e.cost_inr,
          e.is_abnormal ? "Yes" : "No",
        ]),
      };
    }

    case "quality": {
      const qi = scopeByOrg(store.quality_inspections, organisationId);
      return {
        title: "Quality Inspection Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["Inspection", "Batch", "Product", "Inspector", "Sample", "Accepted", "Rejected", "Severity", "Status"],
        rows: qi.map((q) => [
          q.inspection_code,
          q.batch_number,
          q.product_name,
          q.inspector_name,
          q.sample_size,
          q.accepted_quantity,
          q.rejected_quantity,
          q.severity,
          q.status,
        ]),
      };
    }

    case "oee": {
      return {
        title: "Overall Equipment Effectiveness (OEE) Report",
        subtitle: `${orgName} — OEE = Availability x Performance x Quality (DEMO DATA)`,
        columns: ["Machine", "Department", "Availability %", "Performance %", "Quality %", "OEE %", "Runtime (m)", "Downtime (m)"],
        rows: dash.machinePerformance.map((mp) => [
          mp.machine.machine_code,
          mp.departmentName,
          mp.oee.availability_pct,
          mp.oee.performance_pct,
          mp.oee.quality_pct,
          mp.oee.oee_pct,
          mp.oee.run_time_minutes,
          mp.oee.downtime_minutes,
        ]),
      };
    }

    case "downtime": {
      return {
        title: "Equipment Downtime Analysis Report",
        subtitle: `${orgName} — DEMO / SYNTHETIC DATA`,
        columns: ["Machine", "Department", "Status", "Planned (m)", "Runtime (m)", "Downtime (m)", "Est Impact (INR)"],
        rows: dash.machinePerformance.map((mp) => [
          mp.machine.machine_code,
          mp.departmentName,
          mp.machine.status,
          mp.oee.planned_minutes,
          mp.oee.run_time_minutes,
          mp.oee.downtime_minutes,
          Math.round((mp.oee.downtime_minutes / 60) * (org?.settings.downtime_cost_per_hour ?? 4500)),
        ]),
      };
    }
  }
}

export function generateCsvBuffer(report: TabularReport): Buffer {
  const lines = [
    `# ${sanitizeCsvValue(report.title)}`,
    `# ${sanitizeCsvValue(report.subtitle)}`,
    report.columns.map(sanitizeCsvValue).join(","),
    ...report.rows.map((row) => row.map(sanitizeCsvValue).join(",")),
  ];
  return Buffer.from(lines.join("\n"), "utf8");
}

export async function generateExcelBuffer(report: TabularReport): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "MachineIQ Platform";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(report.title.slice(0, 30));
  sheet.addRow([report.title]);
  sheet.getRow(1).font = { bold: true, size: 14, color: { argb: "FF0B1220" } };
  sheet.addRow([report.subtitle]);
  sheet.getRow(2).font = { italic: true, size: 10, color: { argb: "FF64748B" } };
  sheet.addRow([]);

  const headerRow = sheet.addRow(report.columns);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B1220" },
  };

  for (const r of report.rows) {
    sheet.addRow(r);
  }

  sheet.columns.forEach((col) => {
    col.width = 18;
  });

  const arr = await workbook.xlsx.writeBuffer();
  return Buffer.from(arr);
}

export async function generatePdfBuffer(report: TabularReport): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 landscape
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.043, 0.071, 0.125);
  const accent = rgb(0.145, 0.388, 0.922);
  const muted = rgb(0.39, 0.45, 0.55);

  // Header band
  page.drawRectangle({ x: 0, y: 525, width: 842, height: 70, color: navy });
  page.drawText("MACHINEIQ", { x: 36, y: 562, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Intelligence Behind Every Machine.", {
    x: 36,
    y: 544,
    size: 9,
    font,
    color: rgb(0.75, 0.82, 0.94),
  });
  page.drawText(`Generated: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`, {
    x: 610,
    y: 556,
    size: 9,
    font,
    color: rgb(0.75, 0.82, 0.94),
  });

  page.drawText(report.title, { x: 36, y: 492, size: 15, font: bold, color: navy });
  page.drawText(report.subtitle, { x: 36, y: 474, size: 9, font, color: accent });

  const colCount = report.columns.length;
  const tableWidth = 770;
  const colWidth = tableWidth / colCount;
  let y = 444;

  // Column header bar
  page.drawRectangle({ x: 36, y: y - 4, width: tableWidth, height: 22, color: rgb(0.93, 0.95, 0.98) });
  report.columns.forEach((col, i) => {
    page.drawText(String(col).slice(0, 18), {
      x: 42 + i * colWidth,
      y: y + 3,
      size: 8.5,
      font: bold,
      color: navy,
    });
  });

  y -= 24;
  for (const row of report.rows.slice(0, 22)) {
    row.forEach((cell, i) => {
      page.drawText(String(cell ?? "").slice(0, 18), {
        x: 42 + i * colWidth,
        y,
        size: 8,
        font,
        color: rgb(0.15, 0.2, 0.28),
      });
    });
    page.drawLine({
      start: { x: 36, y: y - 5 },
      end: { x: 36 + tableWidth, y: y - 5 },
      thickness: 0.4,
      color: rgb(0.88, 0.9, 0.94),
    });
    y -= 18;
    if (y < 48) break;
  }

  page.drawText(
    "Disclaimer: Demonstration records shown in this report are synthetic and clearly separated from physical factory measurements.",
    { x: 36, y: 22, size: 7.5, font, color: muted }
  );

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
