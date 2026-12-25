"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Play, Square, StepForward } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/ui/DataUI";
import { SCENARIO_META, cn, formatDateTime } from "@/lib/utils";
import type { SimulationScenario } from "@/lib/types";

interface SimSession {
  id: string;
  name: string;
  scenario: SimulationScenario;
  random_seed: number;
  interval_seconds: number;
  status: "running" | "paused" | "stopped" | "completed";
  ticks_generated: number;
  created_at: string;
}

interface Reading {
  id: string;
  machine_id: string;
  temperature_c: number;
  vibration_mm_s: number;
  machine_load_pct: number;
  operating_speed_rpm: number;
  health_score: number;
  energy_kwh: number;
  production_output: number;
  recorded_at: string;
}

export default function SimulationPage() {
  const [sessions, setSessions] = useState<SimSession[]>([]);
  const [machines, setMachines] = useState<{ id: string; machine_code: string; name: string }[]>([]);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("Thermal Stress Test Run");
  const [scenario, setScenario] = useState<SimulationScenario>("normal_operation");
  const [seed, setSeed] = useState(42019);
  const [intervalSec, setIntervalSec] = useState(3);
  const [selectedMachineId, setSelectedMachineId] = useState("");
  const [lastMsg, setLastMsg] = useState("");

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/simulation");
    const data = await res.json();
    setSessions(data.sessions ?? []);
    setMachines(data.machines ?? []);
    setReadings(data.recentReadings ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeSession = sessions.find((s) => s.status === "running") ?? null;

  const generateTick = useCallback(async (sessionId: string) => {
    setBusy(true);
    const res = await fetch("/api/simulation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "tick", session_id: sessionId }),
    });
    if (res.ok) {
      const data = await res.json();
      setLastMsg(
        `Tick #${data.session.ticks_generated} persisted: ${data.readingsGenerated} synthetic readings, ${data.alertsCreated?.length ?? 0} alerts triggered.`
      );
      await load();
    }
    setBusy(false);
  }, [load]);

  // Automatic interval runner while a session is active
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeSession) {
      timerRef.current = setInterval(() => {
        generateTick(activeSession.id);
      }, Math.max(2000, activeSession.interval_seconds * 1000));
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession, generateTick]);

  async function startSession(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/simulation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "start",
        name,
        scenario,
        random_seed: Number(seed),
        interval_seconds: Number(intervalSec),
        machine_ids: selectedMachineId ? [selectedMachineId] : undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setLastMsg(`Started simulation session "${data.session.name}" with seed ${data.session.random_seed}.`);
      await load();
      await generateTick(data.session.id);
    }
    setBusy(false);
  }

  async function stopSession(sessionId: string) {
    setBusy(true);
    await fetch("/api/simulation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "stop", session_id: sessionId }),
    });
    setLastMsg("Simulation session stopped. Historical synthetic readings remain stored.");
    await load();
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Industrial Simulation Engine"
        subtitle="Generate deterministic, seeded synthetic telemetry stored in the database. Zero physical sensors required."
        actions={<DemoBadge label="SYNTHETIC DATA — NOT REAL SENSORS" />}
      />

      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
        <strong>Clear Separation Notice:</strong> Every reading emitted here is explicitly tagged{" "}
        <code className="font-mono">data_source = &quot;demo_simulation&quot;</code> and{" "}
        <code className="font-mono">is_demo_data = true</code>. Generated metrics never masquerade as physical factory measurements.
      </div>

      {/* Controls */}
      <form onSubmit={startSession} className="miq-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Scenario Configuration</h2>
          {activeSession && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                RUNNING · {activeSession.ticks_generated} ticks
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => generateTick(activeSession.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <StepForward className="w-3.5 h-3.5" /> Step Tick
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => stopSession(activeSession.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Session Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="miq-input" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Scenario</label>
            <select value={scenario} onChange={(e) => setScenario(e.target.value as SimulationScenario)} className="miq-input">
              {(Object.keys(SCENARIO_META) as SimulationScenario[]).map((sc) => (
                <option key={sc} value={sc}>{SCENARIO_META[sc].label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Random Seed (Repeatable)</label>
            <input type="number" min={1} value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="miq-input font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Interval (seconds)</label>
            <input type="number" min={2} max={60} value={intervalSec} onChange={(e) => setIntervalSec(Number(e.target.value))} className="miq-input font-mono" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <select
              aria-label="Target machine scope"
              value={selectedMachineId}
              onChange={(e) => setSelectedMachineId(e.target.value)}
              className="miq-input !w-auto text-xs"
            >
              <option value="">All Organisation Machines</option>
              {machines.map((m) => (
                <option key={m.id} value={m.id}>{m.machine_code} — {m.name}</option>
              ))}
            </select>
            <span className="text-xs text-slate-500 hidden md:inline">
              {SCENARIO_META[scenario].description}
            </span>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg shrink-0"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {activeSession ? "Restart With New Scenario" : "Start Simulation"}
          </button>
        </div>

        {lastMsg && (
          <div className="text-xs font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-2 rounded-lg">
            {lastMsg}
          </div>
        )}
      </form>

      {/* Latest Readings Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold">Latest Persisted Readings (Demo Telemetry)</h2>
          </div>
          {loading ? (
            <div className="p-8 flex justify-center text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading...</div>
          ) : (
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium">Machine</th>
                    <th className="px-3 py-2.5 text-right font-medium">Temp</th>
                    <th className="px-3 py-2.5 text-right font-medium">Vib</th>
                    <th className="px-3 py-2.5 text-right font-medium">Load</th>
                    <th className="px-3 py-2.5 text-right font-medium">RPM</th>
                    <th className="px-3 py-2.5 text-right font-medium">kWh</th>
                    <th className="px-3 py-2.5 text-right font-medium">Output</th>
                    <th className="px-3 py-2.5 text-right font-medium">Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                  {readings.slice(0, 25).map((r) => {
                    const m = machines.find((x) => x.id === r.machine_id);
                    return (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-semibold text-[#2563EB]">{m?.machine_code ?? "—"}</td>
                        <td className={cn("px-3 py-2 text-right", r.temperature_c >= 80 && "text-[#DC2626] font-bold")}>{r.temperature_c}°C</td>
                        <td className={cn("px-3 py-2 text-right", r.vibration_mm_s >= 6.5 && "text-[#DC2626] font-bold")}>{r.vibration_mm_s}</td>
                        <td className="px-3 py-2 text-right">{r.machine_load_pct}%</td>
                        <td className="px-3 py-2 text-right">{r.operating_speed_rpm}</td>
                        <td className="px-3 py-2 text-right">{r.energy_kwh}</td>
                        <td className="px-3 py-2 text-right">{r.production_output}</td>
                        <td className="px-3 py-2 text-right">{r.health_score}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 miq-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold">Simulation Session History</h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
            {sessions.map((s) => (
              <div key={s.id} className="p-4 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0B1220] dark:text-white">{s.name}</span>
                  <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border", s.status === "running" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700")}>
                    {s.status}
                  </span>
                </div>
                <div className="text-slate-500">{SCENARIO_META[s.scenario]?.label}</div>
                <div className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Seed: {s.random_seed}</span>
                  <span>{s.ticks_generated} ticks</span>
                </div>
                <div className="text-[10px] text-slate-400">{formatDateTime(s.created_at)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
