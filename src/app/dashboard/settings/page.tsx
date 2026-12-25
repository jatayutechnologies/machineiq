"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { PageHeader } from "@/components/ui/DataUI";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    oee_target: 85,
    energy_cost_per_kwh: 8.5,
    downtime_cost_per_hour: 4500,
    temp_warning_c: 70,
    temp_critical_c: 82,
    vibration_warning_mm_s: 4.2,
    vibration_critical_mm_s: 6.8,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/organisation")
      .then((r) => r.json())
      .then((d) => {
        if (d.organisation?.settings) {
          setSettings((prev) => ({ ...prev, ...d.organisation.settings }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/organisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_org", settings }),
    });
    const data = await res.json();
    setMsg(res.ok ? "Operational thresholds and targets saved." : data.error || "Unable to save settings.");
    setSaving(false);
  }

  if (loading) {
    return <div className="py-20 flex justify-center text-sm text-slate-500 gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Operational Settings & Thresholds"
        subtitle="Configure OEE targets, energy tariffs, downtime costs, and automatic alert thresholds."
      />

      <form onSubmit={save} className="miq-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Target OEE (%)</label>
            <input type="number" min={10} max={100} value={settings.oee_target} onChange={(e) => setSettings({ ...settings, oee_target: Number(e.target.value) })} className="miq-input font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Energy Tariff (₹/kWh)</label>
            <input type="number" step={0.1} min={0.5} value={settings.energy_cost_per_kwh} onChange={(e) => setSettings({ ...settings, energy_cost_per_kwh: Number(e.target.value) })} className="miq-input font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Downtime Cost (₹/hr)</label>
            <input type="number" min={0} value={settings.downtime_cost_per_hour} onChange={(e) => setSettings({ ...settings, downtime_cost_per_hour: Number(e.target.value) })} className="miq-input font-mono" />
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
          <h2 className="text-sm font-semibold mb-3">Automatic Alert Thresholds</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Temperature Warning (°C)</label>
              <input type="number" value={settings.temp_warning_c} onChange={(e) => setSettings({ ...settings, temp_warning_c: Number(e.target.value) })} className="miq-input font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Temperature Critical (°C)</label>
              <input type="number" value={settings.temp_critical_c} onChange={(e) => setSettings({ ...settings, temp_critical_c: Number(e.target.value) })} className="miq-input font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Vibration Warning (mm/s)</label>
              <input type="number" step={0.1} value={settings.vibration_warning_mm_s} onChange={(e) => setSettings({ ...settings, vibration_warning_mm_s: Number(e.target.value) })} className="miq-input font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Vibration Critical (mm/s)</label>
              <input type="number" step={0.1} value={settings.vibration_critical_mm_s} onChange={(e) => setSettings({ ...settings, vibration_critical_mm_s: Number(e.target.value) })} className="miq-input font-mono" />
            </div>
          </div>
        </div>

        {msg && <div className="text-xs px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300">{msg}</div>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </form>
    </div>
  );
}
