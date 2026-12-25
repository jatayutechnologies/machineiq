import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function PublicFooter() {
  return (
    <footer className="bg-[#0B1220] text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <BrandMark inverted />
          <p className="text-sm text-slate-400 leading-relaxed">
            Intelligence Behind Every Machine. Operational analytics, asset
            management, maintenance planning, and scenario simulation for modern
            manufacturing teams.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Platform
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/features" className="hover:text-white transition-colors">Core Modules</Link></li>
            <li><Link href="/pricing" className="hover:text-white transition-colors">Subscription Plans</Link></li>
            <li><Link href="/login" className="hover:text-white transition-colors">Demo Environment</Link></li>
            <li><Link href="/register" className="hover:text-white transition-colors">Register Organisation</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Capabilities
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li>OEE &amp; Performance Analytics</li>
            <li>Synthetic Simulation Engine</li>
            <li>Predictive Maintenance Scoring</li>
            <li>Multi-Tenant RLS Security</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Company
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/about" className="hover:text-white transition-colors">About MachineIQ</Link></li>
            <li><Link href="/contact" className="hover:text-white transition-colors">Request a Demo</Link></li>
            <li className="text-slate-500 text-xs pt-2">
              Note: Demo mode displays clearly labelled synthetic data. Live shop-floor gateway adapters are in pending configuration.
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} MachineIQ Industrial Intelligence Platform. All rights reserved.</span>
          <span>Built with Next.js, TypeScript, Supabase PostgreSQL &amp; Row Level Security</span>
        </div>
      </div>
    </footer>
  );
}
