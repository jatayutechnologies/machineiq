-- =============================================================================
-- MACHINEIQ — Industrial Intelligence SaaS Platform
-- Migration 0001: Normalized Multi-Tenant PostgreSQL Schema
-- =============================================================================
-- Requires PostgreSQL 15+ (Supabase compatible)

create extension if not exists "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 1. SAAS SUBSCRIPTION PLANS
-- =============================================================================
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('starter', 'professional', 'enterprise')),
  name text not null,
  tagline text not null,
  monthly_price_inr integer not null check (monthly_price_inr >= 0),
  annual_price_inr integer not null check (annual_price_inr >= 0),
  max_machines integer not null check (max_machines > 0),
  max_users integer not null check (max_users > 0),
  max_monthly_reports integer not null check (max_monthly_reports > 0),
  features jsonb not null default '[]'::jsonb,
  entitlements jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 2. ROLES & PERMISSIONS
-- =============================================================================
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in (
    'platform_super_admin',
    'organisation_owner',
    'organisation_admin',
    'operations_manager',
    'production_manager',
    'maintenance_manager',
    'operator',
    'viewer'
  )),
  name text not null,
  description text not null,
  permissions jsonb not null default '[]'::jsonb,
  hierarchy_level integer not null default 10,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 3. ORGANISATIONS (TENANTS)
-- =============================================================================
create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  industry text not null default 'General Manufacturing',
  registration_number text,
  address text,
  city text,
  state text,
  country text not null default 'India',
  timezone text not null default 'Asia/Kolkata',
  currency text not null default 'INR',
  contact_email text,
  contact_phone text,
  is_demo boolean not null default false,
  settings jsonb not null default '{
    "oee_target": 85,
    "energy_cost_per_kwh": 8.5,
    "shift_hours": 8,
    "downtime_cost_per_hour": 4500,
    "availability_target": 90,
    "performance_target": 95,
    "quality_target": 99
  }'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 4. USER PROFILES (Linked to Supabase auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  job_title text,
  phone text,
  avatar_url text,
  default_organisation_id uuid references public.organisations(id) on delete set null,
  is_platform_admin boolean not null default false,
  theme_preference text not null default 'light' check (theme_preference in ('light', 'dark', 'system')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 5. ORGANISATION MEMBERS (Multi-tenant membership + RBAC)
-- =============================================================================
create table if not exists public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  invited_email text,
  role_id uuid not null references public.roles(id) on delete restrict,
  department_id uuid,
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  joined_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_user unique (organisation_id, user_id)
);

-- =============================================================================
-- 6. DEPARTMENTS
-- =============================================================================
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  manager_id uuid references public.profiles(id) on delete set null,
  target_oee numeric(5,2) not null default 85.00 check (target_oee >= 0 and target_oee <= 100),
  energy_budget_kwh numeric(12,2) not null default 10000.00,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_dept_code unique (organisation_id, code)
);

alter table public.organisation_members
  add constraint fk_org_members_department
  foreign key (department_id) references public.departments(id) on delete set null;

-- =============================================================================
-- 7. PRODUCTION LINES
-- =============================================================================
create table if not exists public.production_lines (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  code text not null,
  name text not null,
  shift_pattern text not null default '3-Shift Continuous (8h)',
  rated_capacity_per_hour numeric(10,2) not null default 100.00 check (rated_capacity_per_hour > 0),
  status text not null default 'active' check (status in ('active', 'idle', 'maintenance')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_line_code unique (organisation_id, code)
);

-- =============================================================================
-- 8. MACHINE CATEGORIES
-- =============================================================================
create table if not exists public.machine_categories (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  default_temp_warning numeric(6,2) not null default 72.00,
  default_temp_critical numeric(6,2) not null default 85.00,
  default_vibration_warning numeric(6,2) not null default 4.50,
  default_vibration_critical numeric(6,2) not null default 7.00,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 9. MACHINES (ASSET REGISTRY)
-- =============================================================================
create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  production_line_id uuid not null references public.production_lines(id) on delete restrict,
  category_id uuid not null references public.machine_categories(id) on delete restrict,
  machine_code text not null,
  name text not null,
  manufacturer text not null,
  model_number text not null,
  serial_number text not null,
  purchase_date date,
  installation_date date,
  status text not null default 'operational' check (status in (
    'operational', 'idle', 'warning', 'critical', 'maintenance', 'offline'
  )),
  health_score numeric(5,2) not null default 92.00 check (health_score >= 0 and health_score <= 100),
  ideal_cycle_time_sec numeric(8,2) not null default 30.00 check (ideal_cycle_time_sec > 0),
  rated_power_kw numeric(8,2) not null default 15.00 check (rated_power_kw > 0),
  specifications jsonb not null default '{}'::jsonb,
  is_demo_data boolean not null default false,
  last_maintenance_date date,
  next_maintenance_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_machine_code unique (organisation_id, machine_code),
  constraint unique_org_serial unique (organisation_id, serial_number)
);

-- =============================================================================
-- 10. SIMULATION SESSIONS
-- =============================================================================
create table if not exists public.simulation_sessions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  name text not null,
  scenario text not null check (scenario in (
    'normal_operation',
    'high_production_load',
    'low_production_demand',
    'machine_overheating',
    'excessive_vibration',
    'machine_breakdown',
    'recovery_after_maintenance'
  )),
  random_seed integer not null,
  interval_seconds integer not null default 5 check (interval_seconds >= 1 and interval_seconds <= 300),
  machine_ids uuid[] not null default '{}',
  status text not null default 'stopped' check (status in ('running', 'paused', 'stopped', 'completed')),
  ticks_generated integer not null default 0,
  started_at timestamptz,
  stopped_at timestamptz,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 11. MACHINE READINGS (TIME-SERIES TELEMETRY)
-- =============================================================================
create table if not exists public.machine_readings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  simulation_session_id uuid references public.simulation_sessions(id) on delete set null,
  data_source text not null default 'demo_simulation' check (data_source in (
    'demo_simulation', 'manual_entry', 'mqtt', 'opc_ua', 'modbus', 'rest_api', 'csv_import'
  )),
  is_demo_data boolean not null default true,
  temperature_c numeric(6,2) not null,
  vibration_mm_s numeric(6,3) not null,
  machine_load_pct numeric(5,2) not null check (machine_load_pct >= 0 and machine_load_pct <= 150),
  operating_speed_rpm numeric(8,2) not null check (operating_speed_rpm >= 0),
  runtime_minutes numeric(8,2) not null default 0 check (runtime_minutes >= 0),
  health_score numeric(5,2) not null check (health_score >= 0 and health_score <= 100),
  energy_kwh numeric(10,3) not null check (energy_kwh >= 0),
  production_output integer not null default 0 check (production_output >= 0),
  defect_count integer not null default 0 check (defect_count >= 0),
  downtime_minutes numeric(8,2) not null default 0 check (downtime_minutes >= 0),
  recorded_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 12. PRODUCTION ORDERS
-- =============================================================================
create table if not exists public.production_orders (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  order_number text not null,
  product_name text not null,
  product_sku text not null,
  department_id uuid not null references public.departments(id) on delete restrict,
  production_line_id uuid not null references public.production_lines(id) on delete restrict,
  machine_id uuid references public.machines(id) on delete set null,
  shift_name text not null check (shift_name in ('Shift A (06:00-14:00)', 'Shift B (14:00-22:00)', 'Shift C (22:00-06:00)')),
  target_quantity integer not null check (target_quantity > 0),
  actual_quantity integer not null default 0 check (actual_quantity >= 0),
  rejected_quantity integer not null default 0 check (rejected_quantity >= 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'scheduled' check (status in ('planned', 'scheduled', 'in_progress', 'completed', 'on_hold', 'cancelled')),
  planned_start timestamptz not null,
  planned_end timestamptz not null,
  actual_start timestamptz,
  actual_end timestamptz,
  is_demo_data boolean not null default false,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_order_number unique (organisation_id, order_number)
);

-- =============================================================================
-- 13. PRODUCTION LOGS
-- =============================================================================
create table if not exists public.production_logs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  production_order_id uuid not null references public.production_orders(id) on delete cascade,
  machine_id uuid references public.machines(id) on delete set null,
  operator_id uuid references public.profiles(id) on delete set null,
  shift_name text not null,
  units_produced integer not null check (units_produced >= 0),
  units_rejected integer not null default 0 check (units_rejected >= 0),
  runtime_minutes numeric(8,2) not null default 0 check (runtime_minutes >= 0),
  downtime_minutes numeric(8,2) not null default 0 check (downtime_minutes >= 0),
  downtime_reason text,
  is_demo_data boolean not null default false,
  logged_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 14. MAINTENANCE WORK ORDERS
-- =============================================================================
create table if not exists public.maintenance_work_orders (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  work_order_number text not null,
  machine_id uuid not null references public.machines(id) on delete cascade,
  title text not null,
  description text,
  maintenance_type text not null check (maintenance_type in ('preventive', 'corrective', 'predictive', 'inspection')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'assigned', 'in_progress', 'completed', 'overdue')),
  assigned_technician_name text,
  assigned_to uuid references public.profiles(id) on delete set null,
  scheduled_date date not null,
  completed_date date,
  estimated_hours numeric(6,2) not null default 2.00,
  actual_hours numeric(6,2),
  estimated_cost_inr numeric(12,2) not null default 0.00,
  actual_cost_inr numeric(12,2) not null default 0.00,
  root_cause text,
  resolution_notes text,
  is_demo_data boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_wo_number unique (organisation_id, work_order_number)
);

-- =============================================================================
-- 15. MAINTENANCE LOGS
-- =============================================================================
create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  work_order_id uuid not null references public.maintenance_work_orders(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  technician_name text not null,
  action_taken text not null,
  parts_replaced text,
  downtime_minutes numeric(8,2) not null default 0,
  cost_inr numeric(12,2) not null default 0,
  is_demo_data boolean not null default false,
  logged_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 16. QUALITY INSPECTIONS
-- =============================================================================
create table if not exists public.quality_inspections (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  inspection_code text not null,
  batch_number text not null,
  product_name text not null,
  production_order_id uuid references public.production_orders(id) on delete set null,
  machine_id uuid references public.machines(id) on delete set null,
  department_id uuid not null references public.departments(id) on delete restrict,
  inspector_name text not null,
  sample_size integer not null check (sample_size > 0),
  accepted_quantity integer not null check (accepted_quantity >= 0),
  rejected_quantity integer not null check (rejected_quantity >= 0),
  defect_category text,
  severity text not null default 'minor' check (severity in ('none', 'minor', 'major', 'critical')),
  status text not null check (status in ('passed', 'conditional', 'failed')),
  notes text,
  is_demo_data boolean not null default false,
  inspected_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint unique_org_inspection_code unique (organisation_id, inspection_code)
);

-- =============================================================================
-- 17. ENERGY READINGS
-- =============================================================================
create table if not exists public.energy_readings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  machine_id uuid references public.machines(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  energy_kwh numeric(12,3) not null check (energy_kwh >= 0),
  peak_demand_kw numeric(10,2) not null default 0,
  power_factor numeric(4,2) not null default 0.92 check (power_factor >= 0 and power_factor <= 1),
  cost_inr numeric(12,2) not null default 0,
  is_abnormal boolean not null default false,
  data_source text not null default 'demo_simulation',
  is_demo_data boolean not null default true,
  recorded_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 18. ALERTS
-- =============================================================================
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  machine_id uuid references public.machines(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  title text not null,
  message text not null,
  severity text not null check (severity in ('critical', 'high', 'medium', 'informational')),
  category text not null default 'equipment' check (category in (
    'equipment', 'temperature', 'vibration', 'energy', 'quality', 'maintenance', 'production', 'system'
  )),
  metric_name text,
  metric_value numeric(12,3),
  threshold_value numeric(12,3),
  status text not null default 'active' check (status in ('active', 'acknowledged', 'resolved')),
  assigned_to_name text,
  acknowledged_by uuid references public.profiles(id) on delete set null,
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  resolution_notes text,
  is_demo_data boolean not null default true,
  triggered_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 19. NOTIFICATIONS
-- =============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  alert_id uuid references public.alerts(id) on delete set null,
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info', 'warning', 'danger', 'success')),
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 20. PREDICTIONS (PREDICTIVE MAINTENANCE)
-- =============================================================================
create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  model_type text not null check (model_type in ('rule_based_v1', 'sklearn_random_forest', 'sklearn_isolation_forest')),
  health_score numeric(5,2) not null check (health_score >= 0 and health_score <= 100),
  failure_risk_pct numeric(5,2) not null check (failure_risk_pct >= 0 and failure_risk_pct <= 100),
  estimated_rul_hours numeric(8,1),
  estimated_downtime_hours numeric(6,2) not null default 0,
  priority text not null check (priority in ('low', 'medium', 'high', 'critical')),
  anomalies jsonb not null default '[]'::jsonb,
  recommendation text not null,
  explanation text not null,
  is_simulated_data_warning boolean not null default true,
  predicted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 21. REPORTS
-- =============================================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  name text not null,
  category text not null check (category in (
    'production', 'machine_performance', 'maintenance', 'energy', 'quality', 'oee', 'downtime'
  )),
  format text not null check (format in ('pdf', 'csv', 'xlsx')),
  date_from date,
  date_to date,
  row_count integer not null default 0,
  file_size_bytes integer not null default 0,
  storage_path text,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 22. SUBSCRIPTIONS
-- =============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null unique references public.organisations(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'cancelled')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'annual')),
  mode text not null default 'demo_test' check (mode in ('demo_test', 'razorpay_live', 'stripe_live')),
  current_period_start timestamptz not null default timezone('utc', now()),
  current_period_end timestamptz not null default timezone('utc', now()) + interval '30 days',
  external_customer_id text,
  external_subscription_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 23. AUDIT LOGS
-- =============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  user_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 24. INTEGRATION SOURCES (EXTENSIBLE GATEWAY ARCHITECTURE)
-- =============================================================================
create table if not exists public.integration_sources (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  name text not null,
  protocol text not null check (protocol in ('demo_simulator', 'mqtt', 'opc_ua', 'modbus_tcp', 'rest_api', 'csv_import', 'excel_import')),
  endpoint_url text,
  status text not null default 'pending_configuration' check (status in ('active_demo', 'pending_configuration', 'disconnected', 'error')),
  config jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 25. DEMO REQUESTS (PUBLIC CONTACT FORM)
-- =============================================================================
create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  work_email text not null,
  company_name text not null,
  industry text not null,
  machine_count_range text not null,
  phone text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'scheduled', 'closed')),
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- INDEXES FOR PERFORMANCE & TENANT ISOLATION
-- =============================================================================
create index if not exists idx_org_members_org on public.organisation_members(organisation_id);
create index if not exists idx_org_members_user on public.organisation_members(user_id);
create index if not exists idx_departments_org on public.departments(organisation_id);
create index if not exists idx_production_lines_org on public.production_lines(organisation_id);
create index if not exists idx_machines_org on public.machines(organisation_id);
create index if not exists idx_machines_status on public.machines(organisation_id, status);
create index if not exists idx_machine_readings_org_time on public.machine_readings(organisation_id, recorded_at desc);
create index if not exists idx_machine_readings_machine_time on public.machine_readings(machine_id, recorded_at desc);
create index if not exists idx_simulation_sessions_org on public.simulation_sessions(organisation_id, created_at desc);
create index if not exists idx_production_orders_org_status on public.production_orders(organisation_id, status);
create index if not exists idx_production_logs_order on public.production_logs(production_order_id);
create index if not exists idx_work_orders_org_status on public.maintenance_work_orders(organisation_id, status);
create index if not exists idx_quality_inspections_org_time on public.quality_inspections(organisation_id, inspected_at desc);
create index if not exists idx_energy_readings_org_time on public.energy_readings(organisation_id, recorded_at desc);
create index if not exists idx_alerts_org_status on public.alerts(organisation_id, status, severity);
create index if not exists idx_notifications_user_read on public.notifications(organisation_id, is_read);
create index if not exists idx_predictions_org_machine on public.predictions(organisation_id, machine_id, predicted_at desc);
create index if not exists idx_reports_org_time on public.reports(organisation_id, created_at desc);
create index if not exists idx_audit_logs_org_time on public.audit_logs(organisation_id, created_at desc);
create index if not exists idx_integration_sources_org on public.integration_sources(organisation_id);

-- Triggers for updated_at
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'subscription_plans', 'roles', 'organisations', 'profiles', 'organisation_members',
    'departments', 'production_lines', 'machine_categories', 'machines',
    'simulation_sessions', 'production_orders', 'maintenance_work_orders',
    'alerts', 'subscriptions', 'integration_sources'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', tbl, tbl);
  end loop;
end $$;
