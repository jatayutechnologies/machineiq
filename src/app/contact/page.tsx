import { Mail, MapPin, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { DemoRequestForm } from "@/components/DemoRequestForm";

export const metadata = {
  title: "Contact & Request a Demo",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              Product Evaluation
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
              Request a MachineIQ walkthrough
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Share your manufacturing category and equipment count. Our platform team
              can prepare a tailored demonstration environment mirroring your departments,
              lines, and OEE KPIs.
            </p>

            <div className="space-y-4 pt-2 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[#0B1220] dark:text-white">Email</div>
                  <div className="text-slate-500">evaluations@machineiq.example</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[#0B1220] dark:text-white">Primary Target Region</div>
                  <div className="text-slate-500">Pune · Chennai · Bengaluru · Global SMEs</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[#0B1220] dark:text-white">No Hardware Required</div>
                  <div className="text-slate-500">Full synthetic simulation environment included for evaluation.</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <DemoRequestForm />
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
