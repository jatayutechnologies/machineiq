import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type {
  AlertSeverity,
  MachineStatus,
  RoleCode,
  SimulationScenario,
  WorkOrderStatus,
} from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrencyINR(value: number, compact = false): string {
  if (compact) {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(value);
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const MACHINE_STATUS_META: Record<
  MachineStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  operational: {
    label: "Operational",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    dotClass: "bg-emerald-500",
  },
  idle: {
    label: "Idle",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dotClass: "bg-slate-400",
  },
  warning: {
    label: "Warning",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
    dotClass: "bg-amber-500",
  },
  critical: {
    label: "Critical",
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
    dotClass: "bg-red-500",
  },
  maintenance: {
    label: "Maintenance",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
    dotClass: "bg-blue-500",
  },
  offline: {
    label: "Offline",
    badgeClass:
      "bg-zinc-100 text-zinc-600 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-700",
    dotClass: "bg-zinc-500",
  },
};

export const ALERT_SEVERITY_META: Record<
  AlertSeverity,
  { label: string; badgeClass: string }
> = {
  critical: {
    label: "Critical",
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
  },
  high: {
    label: "High",
    badgeClass:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
  medium: {
    label: "Medium",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  informational: {
    label: "Info",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
};

export const WORK_ORDER_STATUS_META: Record<
  WorkOrderStatus,
  { label: string; badgeClass: string }
> = {
  open: {
    label: "Open",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  },
  assigned: {
    label: "Assigned",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  },
  in_progress: {
    label: "In Progress",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
  },
  completed: {
    label: "Completed",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  overdue: {
    label: "Overdue",
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
  },
};

export const SCENARIO_META: Record<
  SimulationScenario,
  { label: string; description: string; riskLevel: "low" | "medium" | "high" }
> = {
  normal_operation: {
    label: "Normal Operation",
    description: "Steady nominal thermal, vibration, load, and cycle output.",
    riskLevel: "low",
  },
  high_production_load: {
    label: "High Production Load",
    description: "Elevated utilization (88–108%), higher energy draw and thermal load.",
    riskLevel: "medium",
  },
  low_production_demand: {
    label: "Low Production Demand",
    description: "Reduced shift loading, intermittent idle intervals, lower output.",
    riskLevel: "low",
  },
  machine_overheating: {
    label: "Machine Overheating",
    description: "Cooling degradation pushes spindle/hydraulic temperatures above critical thresholds.",
    riskLevel: "high",
  },
  excessive_vibration: {
    label: "Excessive Vibration",
    description: "Bearing wear or misalignment raises RMS vibration and scrap probability.",
    riskLevel: "high",
  },
  machine_breakdown: {
    label: "Machine Breakdown",
    description: "Unplanned stop: zero speed, zero output, high downtime accumulation.",
    riskLevel: "high",
  },
  recovery_after_maintenance: {
    label: "Recovery After Maintenance",
    description: "Post-service ramp-up with stabilizing temperatures and restored health score.",
    riskLevel: "low",
  },
};

export const ROLE_LABELS: Record<RoleCode, string> = {
  platform_super_admin: "Platform Super Admin",
  organisation_owner: "Organisation Owner",
  organisation_admin: "Organisation Admin",
  operations_manager: "Operations Manager",
  production_manager: "Production Manager",
  maintenance_manager: "Maintenance Manager",
  operator: "Operator",
  viewer: "Viewer",
};

export const INDUSTRIES = [
  "CNC Machining and Engineering Workshops",
  "Automotive Component Manufacturing",
  "Industrial Assembly Units",
  "Packaging Manufacturing",
  "Food Processing and Manufacturing",
  "Plastic and Injection Moulding",
  "Metal Fabrication",
  "General Manufacturing",
];
