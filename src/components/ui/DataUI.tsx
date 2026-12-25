import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0B1220] dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 whitespace-nowrap">
          {actions}
        </div>
      )}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  tone = "default",
  icon,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: "default" | "success" | "warning" | "danger" | "accent";
  icon?: React.ReactNode;
}) {
  const toneClass =
    tone === "success"
      ? "text-[#16A34A]"
      : tone === "warning"
      ? "text-[#D97706] dark:text-amber-400"
      : tone === "danger"
      ? "text-[#DC2626]"
      : tone === "accent"
      ? "text-[#2563EB]"
      : "text-[#0B1220] dark:text-white";

  return (
    <div className="miq-card p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <div className="text-slate-400 dark:text-slate-500">{icon}</div>
        )}
      </div>
      <div>
        <div className={cn("text-2xl font-bold font-mono tabular-nums tracking-tight", toneClass)}>
          {value}
        </div>
        {subtext && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtext}</p>
        )}
      </div>
    </div>
  );
}

export function DemoBadge({ label = "DEMO DATA" }: { label?: string }) {
  return (
    <span className="inline-flex items-center text-[10px] font-mono font-semibold px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
      {label}
    </span>
  );
}
