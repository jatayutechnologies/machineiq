-- =============================================================================
-- MACHINEIQ — Industrial Intelligence SaaS Platform
-- Migration 0002: Row Level Security (RLS) & Strict Multi-Tenant Isolation
-- =============================================================================

-- Helper functions executed in SECURITY DEFINER context to avoid RLS recursion
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_platform_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.user_organisation_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organisation_id
  from public.organisation_members
  where user_id = auth.uid()
    and status = 'active';
$$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organisation_members om
    join public.roles r on r.id = om.role_id
    where om.organisation_id = target_org
      and om.user_id = auth.uid()
      and om.status = 'active'
      and r.code = any(allowed_roles)
  ) or public.is_platform_admin();
$$;

-- Enable RLS across EVERY table
alter table public.subscription_plans enable row level security;
alter table public.roles enable row level security;
alter table public.organisations enable row level security;
alter table public.profiles enable row level security;
alter table public.organisation_members enable row level security;
alter table public.departments enable row level security;
alter table public.production_lines enable row level security;
alter table public.machine_categories enable row level security;
alter table public.machines enable row level security;
alter table public.simulation_sessions enable row level security;
alter table public.machine_readings enable row level security;
alter table public.production_orders enable row level security;
alter table public.production_logs enable row level security;
alter table public.maintenance_work_orders enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.quality_inspections enable row level security;
alter table public.energy_readings enable row level security;
alter table public.alerts enable row level security;
alter table public.notifications enable row level security;
alter table public.predictions enable row level security;
alter table public.reports enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.integration_sources enable row level security;
alter table public.demo_requests enable row level security;

-- Reference catalogs (public read, admin write)
create policy "plans_select_all" on public.subscription_plans for select using (true);
create policy "plans_admin_write" on public.subscription_plans for all using (public.is_platform_admin());

create policy "roles_select_authenticated" on public.roles for select to authenticated using (true);
create policy "roles_admin_write" on public.roles for all using (public.is_platform_admin());

-- Profiles
create policy "profiles_select_self_or_org" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.organisation_members om
      where om.user_id = profiles.id
        and om.organisation_id in (select public.user_organisation_ids())
    )
  );
create policy "profiles_update_self" on public.profiles for update using (id = auth.uid());

-- Organisations
create policy "orgs_select_member" on public.organisations
  for select using (id in (select public.user_organisation_ids()) or public.is_platform_admin());
create policy "orgs_update_owner_admin" on public.organisations
  for update using (public.has_org_role(id, array['organisation_owner', 'organisation_admin']));
create policy "orgs_insert_authenticated" on public.organisations
  for insert to authenticated with check (true);
create policy "orgs_delete_platform_admin" on public.organisations
  for delete using (public.is_platform_admin());

-- Organisation Members
create policy "members_select_same_org" on public.organisation_members
  for select using (organisation_id in (select public.user_organisation_ids()) or public.is_platform_admin());
create policy "members_manage_admin" on public.organisation_members
  for all using (public.has_org_role(organisation_id, array['organisation_owner', 'organisation_admin']))
  with check (public.has_org_role(organisation_id, array['organisation_owner', 'organisation_admin']));

-- Machine categories (global system categories or org-scoped)
create policy "machine_categories_select" on public.machine_categories
  for select using (organisation_id is null or organisation_id in (select public.user_organisation_ids()) or public.is_platform_admin());
create policy "machine_categories_write" on public.machine_categories
  for all using (organisation_id is not null and public.has_org_role(organisation_id, array['organisation_owner', 'organisation_admin', 'operations_manager']));

-- Generic strict org-isolation policies for operational tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'departments',
    'production_lines',
    'machines',
    'simulation_sessions',
    'machine_readings',
    'production_orders',
    'production_logs',
    'maintenance_work_orders',
    'maintenance_logs',
    'quality_inspections',
    'energy_readings',
    'alerts',
    'notifications',
    'predictions',
    'reports',
    'audit_logs',
    'integration_sources'
  ] loop
    execute format(
      'create policy %I on public.%I for select using (organisation_id in (select public.user_organisation_ids()) or public.is_platform_admin());',
      tbl || '_tenant_select', tbl
    );
    execute format(
      'create policy %I on public.%I for insert with check (
        public.has_org_role(organisation_id, array[
          ''organisation_owner'', ''organisation_admin'', ''operations_manager'',
          ''production_manager'', ''maintenance_manager'', ''operator''
        ])
      );',
      tbl || '_tenant_insert', tbl
    );
    execute format(
      'create policy %I on public.%I for update using (
        public.has_org_role(organisation_id, array[
          ''organisation_owner'', ''organisation_admin'', ''operations_manager'',
          ''production_manager'', ''maintenance_manager'', ''operator''
        ])
      );',
      tbl || '_tenant_update', tbl
    );
    execute format(
      'create policy %I on public.%I for delete using (
        public.has_org_role(organisation_id, array[''organisation_owner'', ''organisation_admin'', ''operations_manager''])
      );',
      tbl || '_tenant_delete', tbl
    );
  end loop;
end $$;

-- Subscriptions (read by org members, updated only by owner/platform admin)
create policy "subscriptions_select_member" on public.subscriptions
  for select using (organisation_id in (select public.user_organisation_ids()) or public.is_platform_admin());
create policy "subscriptions_update_owner" on public.subscriptions
  for update using (public.has_org_role(organisation_id, array['organisation_owner']));
create policy "subscriptions_admin_all" on public.subscriptions
  for all using (public.is_platform_admin());

-- Public demo requests (insert allowed anonymously, read/manage only by platform super admin)
create policy "demo_requests_public_insert" on public.demo_requests
  for insert to anon, authenticated with check (true);
create policy "demo_requests_admin_read" on public.demo_requests
  for select using (public.is_platform_admin());
