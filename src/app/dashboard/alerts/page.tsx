"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCheck, Loader2 } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/ui/DataUI";
import { ALERT_SEVERITY_META, cn, formatDateTime } from "@/lib/utils";
import type { AlertSeverity, AlertStatus } from "@/lib/types";

interface AlertRow {
  id: string;
  machine_code: string | null;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: string;
  status: AlertStatus;
  assigned_to_name?: string;
  triggered_at: string;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [thresholds, setThresholds] = useState<{ temp_warning_c: number; temp_critical_c: number; vibration_warning_mm_s: number; vibration_critical_mm_s: number } | null>(null);
  const [filter, setFilter] = useState<"all" | AlertStatus>("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/alerts");
    const data = await res.json();
    setAlerts(data.alerts ?? []);
    setThresholds(data.thresholds ?? null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(id: string, action: "acknowledge" | "resolve") {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    await load();
  }

  async function markAllRead() {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "all", action: "mark_notifications_read" }),
    });
  }

  const filtered = filter === "all" ? alerts : alerts.filter((a) => a.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts & Notification Centre"
        subtitle="Triage critical equipment alarms, acknowledge warnings, and track resolutions."
        actions={
          <>
            <DemoBadge />
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1829]"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark Notifications Read
            </button>
          </>
        }
      />

      {thresholds && (
        <div className="miq-card p-4 flex flex-wrap gap-6 text-xs">
          <div><span className="text-slate-500">Temp Warning:</span> <strong className="font-mono">{thresholds.temp_warning_c}°C</strong></div>
          <div><span className="text-slate-500">Temp Critical:</span> <strong className="font-mono text-[#DC2626]">{thresholds.temp_critical_c}°C</strong></div>
          <div><span className="text-slate-500">Vibration Warning:</span> <strong className="font-mono">{thresholds.vibration_warning_mm_s} mm/s</strong></div>
          <div><span className="text-slate-500">Vibration Critical:</span> <strong className="font-mono text-[#DC2626]">{thresholds.vibration_critical_mm_s} mm/s</strong></div>
        </div>
      )}

      <div className="flex gap-2">
        {(["all", "active", "acknowledged", "resolved"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors",
              filter === s
                ? "bg-[#0B1220] text-white border-[#0B1220] dark:bg-[#2563EB] dark:border-[#2563EB]"
                : "bg-white dark:bg-[#0F1829] border-slate-200 dark:border-slate-700"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="miq-card p-10 flex justify-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading alerts...</div>
        ) : filtered.length === 0 ? (
          <div className="miq-card p-8 text-center text-sm text-slate-500">No alerts match the selected filter.</div>
        ) : (
          filtered.map((a) => (
            <div key={a.id} className="miq-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border", ALERT_SEVERITY_META[a.severity].badgeClass)}>
                    {ALERT_SEVERITY_META[a.severity].label}
                  </span>
                  {a.machine_code && (
                    <span className="font-mono text-xs text-[#2563EB] font-semibold">{a.machine_code}</span>
                  )}
                  <span className="text-[11px] uppercase font-mono text-slate-400">{a.status}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#0B1220] dark:text-white">{a.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{a.message}</p>
                <div className="text-[11px] text-slate-400 font-mono">
                  {formatDateTime(a.triggered_at)} {a.assigned_to_name ? `· Assigned: ${a.assigned_to_name}` : ""}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {a.status === "active" && (
                  <button
                    type="button"
                    onClick={() => act(a.id, "acknowledge")}
                    className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Check className="w-3.5 h-3.5" /> Acknowledge
                  </button>
                )}
                {a.status !== "resolved" && (
                  <button
                    type="button"
                    onClick={() => act(a.id, "resolve")}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white"
                  >
                    Resolve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
