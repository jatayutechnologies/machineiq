-- =============================================================================
-- MACHINEIQ — Industrial Intelligence SaaS Platform
-- Migration 0003: Auth Provisioning Trigger & OEE Calculation Function
-- =============================================================================

-- Auto-create profile when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Transparent server-side OEE Calculation Function
-- Formula: OEE = Availability * Performance * Quality
create or replace function public.calculate_oee(
  p_planned_production_minutes numeric,
  p_downtime_minutes numeric,
  p_ideal_cycle_time_seconds numeric,
  p_total_units numeric,
  p_good_units numeric
)
returns table (
  availability_pct numeric,
  performance_pct numeric,
  quality_pct numeric,
  oee_pct numeric
)
language plpgsql
immutable
as $$
declare
  v_run_time_min numeric;
  v_avail numeric;
  v_perf numeric;
  v_qual numeric;
begin
  v_run_time_min := greatest(p_planned_production_minutes - p_downtime_minutes, 0);
  v_avail := case when p_planned_production_minutes > 0 then least(v_run_time_min / p_planned_production_minutes, 1) else 0 end;
  v_perf := case when v_run_time_min > 0 then least(((p_ideal_cycle_time_seconds * p_total_units) / 60.0) / v_run_time_min, 1) else 0 end;
  v_qual := case when p_total_units > 0 then least(p_good_units / p_total_units, 1) else 0 end;

  availability_pct := round(v_avail * 100, 2);
  performance_pct := round(v_perf * 100, 2);
  quality_pct := round(v_qual * 100, 2);
  oee_pct := round((v_avail * v_perf * v_qual) * 100, 2);
  return next;
end;
$$;

-- Enable Supabase Realtime on live operational tables
alter publication supabase_realtime add table public.machine_readings;
alter publication supabase_realtime add table public.alerts;
alter publication supabase_realtime add table public.machines;
alter publication supabase_realtime add table public.simulation_sessions;
