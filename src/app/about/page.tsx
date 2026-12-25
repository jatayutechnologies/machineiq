import Image from "next/image";
import { ShieldCheck, Layers, Cpu } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "About MachineIQ",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              Our Vision
            </p>
            <h1 className="text-4xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
              Practical industrial intelligence for SME manufacturers
            </h1>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              MachineIQ exists to close the visibility gap on small and medium-sized
              factory floors. Instead of requiring heavy sensor rollouts on day one,
              teams can standardize assets, production orders, maintenance schedules,
              quality checks, and OEE calculations immediately—then layer in real-time
              gateway telemetry when ready.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <Image
                src="/images/precision-cnc.jpg"
                alt="CNC machining precision interior"
                width={900}
                height={506}
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="miq-card p-6 space-y-2.5">
            <Layers className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-lg font-semibold">Transparency First</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every synthetic reading, rule-based risk score, and projected what-if result is
              explicitly separated from verified industrial measurements.
            </p>
          </div>
          <div className="miq-card p-6 space-y-2.5">
            <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
            <h2 className="text-lg font-semibold">Tenant Isolation by Design</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Built with normalized multi-tenant PostgreSQL tables, Supabase Row Level Security
              policies, server-side RBAC, and traceable audit logs.
            </p>
          </div>
          <div className="miq-card p-6 space-y-2.5">
            <Cpu className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-lg font-semibold">Gateway-Ready Architecture</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Data ingestion interfaces are designed for future MQTT, OPC UA, Modbus TCP,
              REST API, and CSV/Excel adapters without rewriting core analytics.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
