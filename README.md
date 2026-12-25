# MACHINEIQ — Industrial Intelligence SaaS Platform

> **Intelligence Behind Every Machine.**

MachineIQ is a multi-tenant industrial intelligence SaaS platform designed for small and medium-sized manufacturing businesses (SME/MSME) across CNC machining, automotive components, assembly units, packaging, food processing, injection moulding, metal fabrication, and general manufacturing.

## Key Modules (13 Integrated Modules)

1. **Executive Dashboard** (`/dashboard`) — Department-filtered KPIs, OEE, downtime, energy, alerts, trends, and audit trail.
2. **Machine & Asset Management** (`/dashboard/machines`, `/dashboard/machines/[id]`) — Full CRUD lifecycle, specifications, status tracking, telemetry charts, and maintenance history.
3. **Production Management** (`/dashboard/production`) — Orders, shift scheduling (A/B/C), target vs. actual progress, and operator logs.
4. **Monitoring & Simulation Engine** (`/dashboard/simulation`) — Repeatable seeded synthetic telemetry across 7 industrial scenarios with Start/Step/Stop controls and automatic alert generation.
5. **Predictive Maintenance** (`/dashboard/maintenance` + `ml/predictive_maintenance.py`) — Explainable rule-based scoring (`rule_based_v1`) plus a reproducible Scikit-learn training/evaluation pipeline.
6. **Maintenance Management** (`/dashboard/maintenance`) — Work orders, technician assignment, preventive/corrective types, costs, and status workflow.
7. **OEE & Performance Analytics** (`/dashboard/analytics`) — Transparent `Availability × Performance × Quality` breakdowns by machine and production line.
8. **Energy Intelligence** (`/dashboard/energy`) — Department & machine kWh, peak demand, power factor, and abnormal draw detection.
9. **Quality Management** (`/dashboard/quality`) — Batch inspections, accepted/rejected counts, defect tracking, and rejection rates.
10. **Alerts & Notifications** (`/dashboard/alerts`) — Severity triage (`critical`, `high`, `medium`, `informational`), acknowledge/resolve workflows, and configurable thresholds.
11. **What-If Simulator** (`/dashboard/analytics`) — Modeled scenario impact across output, OEE, downtime, energy, and INR operating costs.
12. **Reports & Analytics** (`/dashboard/reports`) — Real server-generated **PDF**, **CSV**, and **Excel (`.xlsx`)** downloads across 7 report categories.
13. **Organisation & Multi-Tenant Governance** (`/dashboard/users`, `/dashboard/organisation`, `/dashboard/settings`, `/dashboard/billing`, `/admin/*`) — 8 RBAC roles, tenant isolation, integrations management, audit logs, and SaaS subscription tiers (demo/test mode).

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Demo environment seeds **Acme Manufacturing Pvt. Ltd.** and an isolated second tenant **Bharat Precision Works Ltd.** to verify multi-tenant isolation.

- **Demo Password (all seeded accounts):** `MachineIQ@2026`
- **Organisation Owner:** `owner@acmemfg.demo`
- **Platform Super Admin:** `superadmin@machineiq.demo`
- **Maintenance Manager:** `maintenance@acmemfg.demo`
- **Tenant B Owner (Isolation check):** `owner@bharatprecision.demo`

## Verification

```bash
npm test       # Unit, tenant isolation, security, simulation & OEE tests
npm run build  # Production Next.js TypeScript & bundle build
```

## Documentation

- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [Supabase Migrations](supabase/migrations/)
- [Deployment Guide (GitHub + Supabase + Vercel)](docs/DEPLOYMENT.md)
- [Scikit-learn Pipeline](ml/predictive_maintenance.py)

## Data & Billing Transparency

- All synthetic telemetry, baseline metrics, and predictive maintenance scores shown in Demo Mode are explicitly labelled as **DEMO DATA** and must not be represented as physical factory measurements or proven real-world accuracy.
- Live gateway integrations (`MQTT`, `OPC UA`, `Modbus TCP`, `CSV/Excel Import`) are displayed transparently as `pending_configuration`.
- Subscriptions operate in `demo_test` mode — no fake payment processing is performed.
