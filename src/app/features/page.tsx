import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Features & Modules",
};

const MODULES = [
  { num: "01", name: "Executive Dashboard", items: ["Total, active, idle & maintenance machine KPIs", "Department & date filtering", "OEE, downtime, energy & alert summary", "Recent audit & operational activity stream"] },
  { num: "02", name: "Machine & Asset Management", items: ["Full CRUD lifecycle & registration", "Department, production line & category assignment", "Specifications, serial numbers & maintenance dates", "Detailed machine telemetry & service history pages"] },
  { num: "03", name: "Production Management", items: ["Production orders & shift scheduling (A / B / C)", "Target vs actual output tracking", "Operator production & downtime logging", "Department-wise efficiency reporting"] },
  { num: "04", name: "Monitoring & Simulation Engine", items: ["7 repeatable seeded industrial scenarios", "Temperature, vibration, load, RPM & energy generation", "Start, step tick, and Stop controls", "Clear DEMO DATA labelling throughout"] },
  { num: "05", name: "Predictive Maintenance", items: ["Health score & failure risk estimation", "Explainable rule-based anomaly detection", "Estimated RUL & downtime priority", "Scikit-learn training script (ml/predictive_maintenance.py)"] },
  { num: "06", name: "Maintenance Management", items: ["Preventive, corrective & predictive work orders", "Technician assignment & status workflow", "Estimated vs actual cost tracking (INR)", "Service log & overdue tracking"] },
  { num: "07", name: "OEE & Performance Analytics", items: ["Transparent formula: Availability × Performance × Quality", "Machine-wise & production-line OEE comparison", "Historical trends & loss decomposition", "Configurable organisation targets"] },
  { num: "08", name: "Energy Intelligence", items: ["Total, department-wise & machine-wise kWh", "Power factor & peak demand monitoring", "Abnormal consumption detection", "Tariff-based cost estimation"] },
  { num: "09", name: "Quality Management", items: ["Batch-wise quality inspection records", "Accepted vs rejected tracking", "Defect category & severity tagging", "Automatic Pass / Conditional / Fail classification"] },
  { num: "10", name: "Alerts & Notification Centre", items: ["Critical, High, Medium & Info severities", "Acknowledge, assign & resolve workflow", "Configurable temperature & vibration thresholds", "In-app notification feed"] },
  { num: "11", name: "What-If Operational Simulator", items: ["Demand increase & capacity cut scenarios", "Maintenance delay & downtime impact", "Energy tariff escalation modeling", "Baseline vs projected cost & OEE comparison"] },
  { num: "12", name: "Reports & Analytics Exports", items: ["7 report categories including OEE & Downtime", "Real server-generated PDF downloads", "Formula-injection-safe CSV exports", "Styled Excel (.xlsx) workbook exports"] },
  { num: "13", name: "Organisation & Multi-Tenant Governance", items: ["Strict tenant isolation via organisation_id & Supabase RLS", "8 built-in RBAC roles from Super Admin to Viewer", "Department management & user invitations", "Integration blueprints & complete audit logs"] },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            Platform Specification
          </p>
          <h1 className="text-4xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
            13 interconnected industrial intelligence modules
          </h1>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Every module in MachineIQ connects to the same normalized relational schema,
            enforcing strict organisation-level isolation and audit logging.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULES.map((m) => (
            <div key={m.num} className="miq-card p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#2563EB]">MODULE {m.num}</span>
              </div>
              <h2 className="text-lg font-semibold text-[#0B1220] dark:text-white">{m.name}</h2>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mt-1">
                {m.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="miq-card p-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#0B1220] text-white border-[#162235]">
          <div>
            <h2 className="text-xl font-bold">See every module running live</h2>
            <p className="text-sm text-slate-300 mt-1">
              Sign in with one click into the pre-seeded Acme Manufacturing demo organisation.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg shrink-0"
          >
            Explore Platform <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
