import Link from "next/link";
import { Check, Info } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { getStore } from "@/lib/db";
import { formatCurrencyINR } from "@/lib/utils";

export const metadata = {
  title: "Pricing & Subscription Plans",
};

export default function PricingPage() {
  const plans = getStore().subscription_plans;

  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1 py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            Subscription Architecture
          </p>
          <h1 className="text-4xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
            Transparent tiers for manufacturing teams
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Start with essential asset and shift visibility and unlock predictive maintenance,
            OEE analytics, and multi-plant governance as operations scale.
          </p>
        </div>

        <div className="max-w-3xl mx-auto flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 text-amber-900 dark:text-amber-200 text-sm">
          <Info className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            <strong>Demo / Test Billing Mode:</strong> No live payment gateway is charged
            in this environment. Architecture is prepared for future Razorpay and Stripe
            integration. Plan selection can be tested freely inside the Billing dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isPro = plan.code === "professional";
            return (
              <div
                key={plan.id}
                className={`p-7 rounded-xl border flex flex-col ${
                  isPro
                    ? "bg-[#0B1220] text-white border-[#2563EB] shadow-lg"
                    : "bg-white dark:bg-[#0F1829] text-[#0B1220] dark:text-white border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  {isPro && (
                    <span className="text-xs font-medium bg-[#2563EB] text-white px-2.5 py-0.5 rounded-full">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className={`text-sm mt-2 ${isPro ? "text-slate-300" : "text-slate-600 dark:text-slate-400"}`}>
                  {plan.tagline}
                </p>

                <div className="mt-6">
                  <span className="text-3xl font-bold font-mono tabular-nums">
                    {formatCurrencyINR(plan.monthly_price_inr)}
                  </span>
                  <span className={`text-sm ml-1 ${isPro ? "text-slate-400" : "text-slate-500"}`}>
                    / month
                  </span>
                  <div className={`text-xs mt-1 ${isPro ? "text-blue-300" : "text-slate-500"}`}>
                    or {formatCurrencyINR(plan.annual_price_inr)} / year (save 2 months)
                  </div>
                </div>

                <div className={`grid grid-cols-3 gap-2 my-6 p-3 rounded-lg text-center ${isPro ? "bg-[#162235]" : "bg-slate-50 dark:bg-slate-800/60"}`}>
                  <div>
                    <div className="font-mono font-bold text-sm">{plan.max_machines}</div>
                    <div className="text-[11px] opacity-70">Machines</div>
                  </div>
                  <div>
                    <div className="font-mono font-bold text-sm">{plan.max_users}</div>
                    <div className="text-[11px] opacity-70">Users</div>
                  </div>
                  <div>
                    <div className="font-mono font-bold text-sm">{plan.max_monthly_reports}</div>
                    <div className="text-[11px] opacity-70">Reports/mo</div>
                  </div>
                </div>

                <ul className="space-y-2.5 text-sm flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isPro ? "text-blue-400" : "text-[#16A34A]"}`} />
                      <span className={isPro ? "text-slate-200" : "text-slate-700 dark:text-slate-300"}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/register"
                  className={`mt-8 w-full text-center text-sm font-medium py-2.5 rounded-lg transition-colors ${
                    isPro
                      ? "bg-[#2563EB] hover:bg-blue-700 text-white"
                      : "bg-[#0B1220] hover:bg-[#162235] dark:bg-slate-800 dark:hover:bg-slate-700 text-white"
                  }`}
                >
                  Create Organisation
                </Link>
              </div>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
