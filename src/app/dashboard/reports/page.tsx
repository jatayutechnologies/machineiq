"use client";

import { useCallback, useEffect, useState } from "react";
import { FileDown, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/ui/DataUI";
import { formatDateTime } from "@/lib/utils";

const CATEGORIES = [
  { id: "oee", title: "OEE Report", desc: "Availability, Performance, Quality, and overall equipment effectiveness." },
  { id: "production", title: "Production Report", desc: "Order targets, actual output, rejected counts, and shift statuses." },
  { id: "machine_performance", title: "Machine Performance", desc: "Fleet health scores, latest temperature, vibration, load, and OEE." },
  { id: "maintenance", title: "Maintenance Report", desc: "Preventive/corrective work orders, technicians, schedules, and costs." },
  { id: "energy", title: "Energy Report", desc: "Department and machine kWh usage, peak demand, and power factor." },
  { id: "quality", title: "Quality Report", desc: "Batch inspection samples, accepted/rejected units, and defects." },
  { id: "downtime", title: "Downtime Report", desc: "Planned vs. runtime vs. downtime minutes and estimated INR cost." },
] as const;

interface ReportRecord {
  id: string;
  name: string;
  category: string;
  format: string;
  row_count: number;
  file_size_bytes: number;
  created_at: string;
}

export default function ReportsPage() {
  const [history, setHistory] = useState<ReportRecord[]>([]);
  const [downloading, setDownloading] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/reports");
    const data = await res.json();
    setHistory(data.reports ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function download(category: string, format: "pdf" | "csv" | "xlsx") {
    const key = `${category}-${format}`;
    setDownloading(key);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, format }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `machineiq-${category}-${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      await load();
    } finally {
      setDownloading("");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics Exports"
        subtitle="Generate and download real server-side reports in PDF, CSV, and Excel (.xlsx) formats."
        actions={<DemoBadge />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat) => (
          <div key={cat.id} className="miq-card p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1220] dark:text-white">{cat.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{cat.desc}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={downloading !== ""}
                onClick={() => download(cat.id, "pdf")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-lg bg-[#0B1220] hover:bg-[#162235] dark:bg-[#2563EB] dark:hover:bg-blue-700 text-white"
              >
                {downloading === `${cat.id}-pdf` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                PDF
              </button>
              <button
                type="button"
                disabled={downloading !== ""}
                onClick={() => download(cat.id, "csv")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {downloading === `${cat.id}-csv` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                CSV
              </button>
              <button
                type="button"
                disabled={downloading !== ""}
                onClick={() => download(cat.id, "xlsx")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {downloading === `${cat.id}-xlsx` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
                Excel
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="miq-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">Export History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Report Name</th>
                <th className="px-4 py-2.5 text-left font-medium">Format</th>
                <th className="px-4 py-2.5 text-right font-medium">Rows</th>
                <th className="px-4 py-2.5 text-right font-medium">Size</th>
                <th className="px-4 py-2.5 text-left font-medium">Generated At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs uppercase">{r.format}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">{r.row_count}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">{(r.file_size_bytes / 1024).toFixed(1)} KB</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
