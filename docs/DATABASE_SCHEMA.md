# MachineIQ Database Schema & ER Diagram

MachineIQ uses a normalized, multi-tenant **Supabase PostgreSQL** schema designed for strict tenant isolation via Row Level Security (RLS). Every operational record carries an `organisation_id` foreign key and is enforced at the database layer using `SECURITY DEFINER` helper functions (`public.user_organisation_ids()`, `public.has_org_role()`, `public.is_platform_admin()`).

## Entity Relationship Diagram

```mermaid
erDiagram
    organisations ||--o{ organisation_members : has
    profiles ||--o{ organisation_members : belongs_to
    roles ||--o{ organisation_members : assigns
    organisations ||--o{ departments : owns
    departments ||--o{ production_lines : contains
    organisations ||--o{ machines : owns
    departments ||--o{ machines : houses
    production_lines ||--o{ machines : includes
    machine_categories ||--o{ machines : classifies
    machines ||--o{ machine_readings : emits
    simulation_sessions ||--o{ machine_readings : generates
    machines ||--o{ production_orders : executes
    production_orders ||--o{ production_logs : tracks
    machines ||--o{ maintenance_work_orders : requires
    maintenance_work_orders ||--o{ maintenance_logs : logs
    production_orders ||--o{ quality_inspections : inspects
    departments ||--o{ energy_readings : consumes
    machines ||--o{ energy_readings : consumes
    machines ||--o{ alerts : triggers
    alerts ||--o{ notifications : dispatches
    machines ||--o{ predictions : predicts
    organisations ||--o{ reports : generates
    organisations ||--|| subscriptions : holds
    subscription_plans ||--o{ subscriptions : defines
    organisations ||--o{ audit_logs : records
    organisations ||--o{ integration_sources : configures
```

## Migration Files

1. [`supabase/migrations/0001_schema.sql`](../supabase/migrations/0001_schema.sql) — Creates all 25 normalized tables, UUID keys, CHECK constraints, foreign keys, composite performance indexes, and `updated_at` triggers.
2. [`supabase/migrations/0002_rls.sql`](../supabase/migrations/0002_rls.sql) — Enables Row Level Security on every table and creates tenant-isolation + RBAC policies.
3. [`supabase/migrations/0003_functions.sql`](../supabase/migrations/0003_functions.sql) — Adds Supabase Auth profile provisioning trigger, transparent `calculate_oee()` SQL function, and Realtime publication config.
4. [`supabase/seed.sql`](../supabase/seed.sql) — Seeds subscription plans, RBAC roles, global machine categories, and two isolated demo tenants (**Acme Manufacturing Pvt. Ltd.** and **Bharat Precision Works Ltd.**).
