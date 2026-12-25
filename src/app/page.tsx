import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  ClipboardCheck,
  Cpu,
  Factory,
  FileDown,
  Gauge,
  Layers,
  ShieldCheck,
  Sliders,
  Wrench,
  Zap,
} from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { INDUSTRIES } from "@/lib/utils";

const PROBLEMS = [
  {
    title: "Fragmented Shop-Floor Visibility",
    description:
      "Production targets, machine stoppages, and scrap counts live in separate paper logs and spreadsheets—leaving managers reacting hours after a shift ends.",
  },
  {
    title: "Reactive Breakdown Maintenance",
    description:
      "Without systematic health tracking and warning thresholds, small thermal or vibration drifts turn into costly unplanned halts.",
  },
  {
    title: "Unclear OEE & Energy Waste",
    description:
      "Availability, performance, and quality losses are rarely calculated consistently across lines, obscuring where capacity and power tariffs leak.",
  },
];

const CORE_MODULES = [
  {
    icon: BarChart3,
    title: "Executive Dashboard",
    text: "Department-filtered KPIs across active machines, OEE, downtime, alerts, and energy consumption.",
  },
  {
    icon: Cpu,
    title: "Machine & Asset Registry",
    text: "Lifecycle tracking with machine codes, specs, serial numbers, status indicators, and service logs.",
  },
  {
    icon: Layers,
    title: "Production Management",
    text: "Shift orders, target vs. actual output, progress tracking, and operator downtime logging.",
  },
  {
    icon: Activity,
    title: "Simulation Engine",
    text: "Seeded synthetic telemetry across 7 industrial scenarios with real-time database persistence.",
  },
  {
    icon: ShieldCheck,
    title: "Predictive Maintenance",
    text: "Explainable rule-based failure risk scoring plus an extensible Scikit-learn evaluation pipeline.",
  },
  {
    icon: Wrench,
    title: "Maintenance Work Orders",
    text: "Preventive and corrective work orders, technician assignments, cost tracking, and status workflows.",
  },
  {
    icon: Gauge,
    title: "OEE Analytics",
    text: "Transparent Availability × Performance × Quality breakdowns by machine and production line.",
  },
  {
    icon: Zap,
    title: "Energy & Quality",
    text: "Department energy budgets, abnormal draw flags, batch inspection logs, and rejection rates.",
  },
  {
    icon: Sliders,
    title: "What-If Simulator",
    text: "Estimate how demand shifts, maintenance delays, or capacity cuts impact costs and OEE.",
  },
  {
    icon: Bell,
    title: "Alerts & Notifications",
    text: "Centralized severity triage with acknowledgement, assignment, and resolution tracking.",
  },
  {
    icon: FileDown,
    title: "Reports (PDF, CSV, Excel)",
    text: "Server-generated downloads across production, maintenance, OEE, energy, quality, and downtime.",
  },
  {
    icon: ClipboardCheck,
    title: "Multi-Tenant Governance",
    text: "8 RBAC roles, organisation isolation with Supabase Row Level Security, and full audit trails.",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "₹4,999",
    tagline: "Essential visibility for small machining and job-shop units.",
    features: [
      "Executive Dashboard & Asset Registry (up to 10 machines)",
      "Production Order & Shift Tracking",
      "Up to 5 Team Members",
      "Synthetic Demo Simulation Engine",
      "Standard CSV Report Exports",
    ],
    highlighted: false,
  },
  {
    name: "Professional",
    price: "₹14,999",
    tagline: "Full operational intelligence for growing SME factories.",
    features: [
      "Up to 50 Machines & 25 Team Members",
      "OEE, Energy & Quality Analytics",
      "Predictive Maintenance Scoring",
      "Maintenance Work Orders & History",
      "What-If Scenario Simulator",
      "PDF, CSV & Excel Report Exports",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "₹39,999",
    tagline: "Multi-plant governance, custom RBAC and gateway readiness.",
    features: [
      "Up to 500 Machines & 250 Team Members",
      "Multi-Organisation Super Admin Controls",
      "Granular Roles & Audit Logging",
      "Gateway Blueprints (MQTT / OPC UA / Modbus)",
      "Higher Report Limits & Priority Support",
    ],
    highlighted: false,
  },
];

const FAQS = [
  {
    q: "Do we need physical IoT sensors or PLCs to evaluate MachineIQ?",
    a: "No. MachineIQ ships with a built-in seeded Industrial Simulation Engine that generates logically consistent demonstration readings (temperature, vibration, load, RPM, energy, output) clearly labelled as DEMO DATA.",
  },
  {
    q: "How is our organisation's manufacturing data kept isolated?",
    a: "Every table enforces strict organisation_id scoping backed by Supabase PostgreSQL Row Level Security (RLS) policies and server-side RBAC checks. One organisation cannot access another organisation's records.",
  },
  {
    q: "Are the predictive maintenance scores proven on real factory failures?",
    a: "No. Demo mode runs an explainable rule-based scoring engine on synthetic data alongside a reproducible Scikit-learn pipeline (ml/predictive_maintenance.py). Simulated results validate software logic only and are never claimed as real-world accuracy.",
  },
  {
    q: "How do subscriptions and billing work right now?",
    a: "Subscription tier switching operates transparently in demo/test mode so teams can test entitlements and usage tracking without entering payment details. Razorpay and Stripe webhook adapters are prepared for commercial launch.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#070D18]">
      <PublicHeader />

      <main>
        {/* 1. HERO SECTION */}
        <section className="relative bg-[#0B1220] text-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-400">
                MachineIQ · Manufacturing Operations &amp; Intelligence SaaS
              </p>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.08]">
                Smarter Manufacturing Starts with MachineIQ.
              </h1>
              <p className="text-lg text-slate-300 leading-relaxed max-w-xl">
                One intelligent platform to monitor operations, improve production
                efficiency and manage industrial assets.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white font-medium text-sm px-6 py-3 rounded-lg transition-colors"
                >
                  Explore Platform
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 border border-slate-600 hover:border-slate-400 text-white font-medium text-sm px-6 py-3 rounded-lg transition-colors"
                >
                  Request a Demo
                </Link>
              </div>
              <p className="text-xs text-slate-400 pt-1">
                Includes full interactive demo organisation (<span className="text-slate-200 font-medium">Acme Manufacturing Pvt. Ltd.</span>) powered by clearly labelled synthetic telemetry.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-700/80 shadow-2xl bg-[#162235]">
                <Image
                  src="/images/hero-factory.jpg"
                  alt="Modern CNC manufacturing floor monitored with industrial intelligence software"
                  width={1200}
                  height={675}
                  priority
                  className="w-full h-auto object-cover"
                />
                <div className="px-5 py-3.5 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="font-mono">DEMO ARCHITECTURE · 13 INTERCONNECTED MODULES</span>
                  <span className="text-blue-300">Multi-Tenant PostgreSQL + RLS</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. PRODUCT INTRODUCTION */}
        <section className="py-20 bg-[#F5F7FA] dark:bg-[#0B1220] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
                <Image
                  src="/images/precision-cnc.jpg"
                  alt="Precision CNC vertical machining center interior"
                  width={900}
                  height={506}
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
                Intelligence Behind Every Machine.
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                Built specifically for SME &amp; MSME manufacturing operations
              </h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Most industrial software forces growing factories to choose between
                manual spreadsheets and expensive multi-year ERP rollouts. MachineIQ
                delivers an accessible, modular cloud platform connecting machine
                assets, production orders, preventive maintenance, OEE analytics,
                quality records, and energy oversight under one clean workspace.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-lg bg-white dark:bg-[#0F1829] border border-slate-200 dark:border-slate-800">
                  <div className="font-mono text-2xl font-bold text-[#0B1220] dark:text-white tabular-nums">13</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Integrated Operations Modules</div>
                </div>
                <div className="p-4 rounded-lg bg-white dark:bg-[#0F1829] border border-slate-200 dark:border-slate-800">
                  <div className="font-mono text-2xl font-bold text-[#0B1220] dark:text-white tabular-nums">7</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Seeded Simulation Scenarios</div>
                </div>
                <div className="p-4 rounded-lg bg-white dark:bg-[#0F1829] border border-slate-200 dark:border-slate-800">
                  <div className="font-mono text-2xl font-bold text-[#0B1220] dark:text-white tabular-nums">8</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tenant-Scoped RBAC Roles</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3 & 4. INDUSTRY PROBLEMS & MACHINEIQ SOLUTIONS */}
        <section className="py-20 bg-white dark:bg-[#070D18]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB] mb-2">
                From Shop-Floor Blind Spots to Operational Clarity
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                Solving everyday manufacturing bottlenecks
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PROBLEMS.map((item, idx) => (
                <div
                  key={item.title}
                  className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F7FA] dark:bg-[#0F1829]"
                >
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    0{idx + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-[#0B1220] dark:text-white mt-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. CORE FEATURES */}
        <section className="py-20 bg-[#F5F7FA] dark:bg-[#0B1220] border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB] mb-2">
                  Platform Architecture
                </p>
                <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                  Independent modules working from one unified database
                </h2>
              </div>
              <Link
                href="/features"
                className="text-sm font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1"
              >
                Explore full specification <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {CORE_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.title}
                    className="p-5 rounded-xl bg-white dark:bg-[#0F1829] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#2563EB] flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0B1220] dark:text-white">
                      {mod.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {mod.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS */}
        <section className="py-20 bg-white dark:bg-[#070D18]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB] mb-2">
                Deployment Workflow
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                How MachineIQ rolls out across your plant
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                {
                  step: "Step 1",
                  title: "Register Assets & Lines",
                  body: "Define departments, production lines, shifts, and equipment specifications in minutes.",
                },
                {
                  step: "Step 2",
                  title: "Simulate or Connect",
                  body: "Validate workflows immediately with the seeded simulation engine before connecting MQTT or OPC UA gateways.",
                },
                {
                  step: "Step 3",
                  title: "Monitor OEE & Health",
                  body: "Track Availability, Performance, Quality, abnormal energy draw, and rule-based failure risk alerts.",
                },
                {
                  step: "Step 4",
                  title: "Act & Export Reports",
                  body: "Assign maintenance work orders, run What-If planning scenarios, and download PDF, CSV, or Excel summaries.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1829]"
                >
                  <div className="text-xs font-mono font-semibold text-[#2563EB] uppercase tracking-wider">
                    {s.step}
                  </div>
                  <h3 className="text-base font-semibold text-[#0B1220] dark:text-white mt-2">
                    {s.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {s.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7 & 8. INDUSTRY APPLICATIONS + DASHBOARD PREVIEW */}
        <section className="py-20 bg-[#0B1220] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-400">
                Target Manufacturing Sectors
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.02em]">
                Adaptable across discrete and process industries
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Machine categories and alert thresholds are fully configurable, enabling
                manufacturing SMEs to start with CNC machining, press shops, or assembly
                lines and expand later.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {INDUSTRIES.map((industry) => (
                  <div
                    key={industry}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#162235] border border-slate-700/80 text-sm text-slate-200"
                  >
                    <Factory className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">{industry}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-700/80 bg-[#162235]">
                <Image
                  src="/images/assembly-inspection.jpg"
                  alt="Engineer performing precision quality inspection in modern industrial unit"
                  width={960}
                  height={540}
                  className="w-full h-auto object-cover"
                />
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-700/80">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Interactive Executive Workspace
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Explore Acme Manufacturing Pvt. Ltd. with live database CRUD &amp; simulations.
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="shrink-0 text-xs font-medium bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-center"
                  >
                    Launch Demo
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10. SUBSCRIPTION PLANS */}
        <section className="py-20 bg-[#F5F7FA] dark:bg-[#0B1220] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB] mb-2">
                Commercial SaaS Tiers
              </p>
              <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                Predictable plans built for growing factories
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                Billing currently operates in demo/test mode. Payment gateways (Razorpay / Stripe) are architecture-ready and not charged during evaluation.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`p-7 rounded-xl border flex flex-col ${
                    plan.highlighted
                      ? "bg-[#0B1220] text-white border-[#2563EB] shadow-lg"
                      : "bg-white dark:bg-[#0F1829] text-[#0B1220] dark:text-white border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mt-2 ${plan.highlighted ? "text-slate-300" : "text-slate-600 dark:text-slate-400"}`}>
                    {plan.tagline}
                  </p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-3xl font-bold font-mono tabular-nums">{plan.price}</span>
                    <span className={`text-sm ${plan.highlighted ? "text-slate-400" : "text-slate-500"}`}>
                      / month
                    </span>
                  </div>
                  <ul className="mt-6 space-y-3 text-sm flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className={`w-4 h-4 shrink-0 mt-0.5 ${plan.highlighted ? "text-blue-400" : "text-[#16A34A]"}`} />
                        <span className={plan.highlighted ? "text-slate-200" : "text-slate-700 dark:text-slate-300"}>
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/register"
                    className={`mt-8 w-full text-center text-sm font-medium py-2.5 rounded-lg transition-colors ${
                      plan.highlighted
                        ? "bg-[#2563EB] hover:bg-blue-700 text-white"
                        : "bg-[#0B1220] hover:bg-[#162235] dark:bg-slate-800 dark:hover:bg-slate-700 text-white"
                    }`}
                  >
                    Start Free Evaluation
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 11. FAQ */}
        <section className="py-20 bg-white dark:bg-[#070D18]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-4">
              {FAQS.map((faq) => (
                <div
                  key={faq.q}
                  className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F7FA] dark:bg-[#0F1829]"
                >
                  <h3 className="text-base font-semibold text-[#0B1220] dark:text-white">
                    {faq.q}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 12. CTA BAND */}
        <section className="py-16 bg-[#162235] text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em]">
                Ready to evaluate MachineIQ on your workflows?
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Sign in to the interactive demo environment or request a tailored walkthrough.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/login"
                className="bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
              >
                Explore Platform
              </Link>
              <Link
                href="/contact"
                className="border border-slate-500 hover:border-white text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
              >
                Request a Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
