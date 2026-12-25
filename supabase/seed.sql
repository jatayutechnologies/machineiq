-- =============================================================================
-- MACHINEIQ — Industrial Intelligence SaaS Platform
-- Demo Seed Script (Acme Manufacturing Pvt. Ltd. + Tenant Isolation Fixture)
-- =============================================================================
-- All seeded operational data is explicitly flagged is_demo_data = true.

-- 1. Subscription Plans
insert into public.subscription_plans (code, name, tagline, monthly_price_inr, annual_price_inr, max_machines, max_users, max_monthly_reports, features, entitlements)
values
  ('starter', 'Starter', 'Essential monitoring for small machining & job-shop units', 4999, 49990, 10, 5, 20,
    '["Basic Executive Dashboard", "Machine & Asset Registry (up to 10)", "Production Order Tracking", "Up to 5 Team Members", "Standard CSV Reports", "Demo Simulation Mode"]'::jsonb,
    '{"predictive_maintenance": false, "maintenance_management": false, "oee_analytics": false, "what_if_simulator": false, "custom_roles": false, "integrations": false, "advanced_reports": false}'::jsonb
  ),
  ('professional', 'Professional', 'Full operational intelligence for growing SME factories', 14999, 149990, 50, 25, 200,
    '["All Starter Features", "OEE & Performance Analytics", "Predictive Maintenance Intelligence", "Maintenance Work Orders & Calendar", "Energy & Quality Management", "What-If Scenario Simulator", "PDF, CSV & Excel Report Exports"]'::jsonb,
    '{"predictive_maintenance": true, "maintenance_management": true, "oee_analytics": true, "what_if_simulator": true, "custom_roles": false, "integrations": false, "advanced_reports": true}'::jsonb
  ),
  ('enterprise', 'Enterprise', 'Multi-plant governance, custom RBAC & industrial integrations', 39999, 399990, 500, 250, 2000,
    '["All Professional Features", "Multi-Organisation Governance", "Custom Roles & Granular Permissions", "Gateway Architecture (MQTT / OPC UA / Modbus)", "Higher Usage Limits & SLA", "Dedicated Priority Support"]'::jsonb,
    '{"predictive_maintenance": true, "maintenance_management": true, "oee_analytics": true, "what_if_simulator": true, "custom_roles": true, "integrations": true, "advanced_reports": true}'::jsonb
  )
on conflict (code) do nothing;

-- 2. System Roles
insert into public.roles (code, name, description, hierarchy_level, permissions)
values
  ('platform_super_admin', 'Platform Super Admin', 'Full platform-wide SaaS governance across all tenant organisations', 100, '["*"]'::jsonb),
  ('organisation_owner', 'Organisation Owner', 'Full ownership of organisation settings, billing, users, and assets', 90, '["org:*", "billing:*", "users:*", "machines:*", "production:*", "maintenance:*", "analytics:*", "reports:*", "simulation:*"]'::jsonb),
  ('organisation_admin', 'Organisation Admin', 'Manage users, departments, assets, and operational configurations', 80, '["org:write", "users:*", "machines:*", "production:*", "maintenance:*", "analytics:*", "reports:*", "simulation:*"]'::jsonb),
  ('operations_manager', 'Operations Manager', 'Oversee production, OEE, energy, quality, alerts, and reporting', 70, '["machines:read", "machines:write", "production:*", "maintenance:read", "analytics:*", "reports:*", "alerts:*", "simulation:*"]'::jsonb),
  ('production_manager', 'Production Manager', 'Manage production orders, shifts, schedules, and quality logs', 60, '["machines:read", "production:*", "quality:*", "analytics:read", "reports:read"]'::jsonb),
  ('maintenance_manager', 'Maintenance Manager', 'Manage work orders, preventive schedules, and predictive alerts', 60, '["machines:read", "machines:write", "maintenance:*", "alerts:*", "predictions:*", "reports:read"]'::jsonb),
  ('operator', 'Operator', 'Log shift output, acknowledge machine alerts, and inspect assets', 40, '["machines:read", "production:log", "quality:log", "alerts:ack", "maintenance:view"]'::jsonb),
  ('viewer', 'Viewer', 'Read-only access to dashboards, analytics, and exported reports', 20, '["dashboard:read", "machines:read", "analytics:read", "reports:read"]'::jsonb)
on conflict (code) do nothing;

-- 3. Global Machine Categories
insert into public.machine_categories (id, organisation_id, code, name, description, default_temp_warning, default_temp_critical, default_vibration_warning, default_vibration_critical)
values
  ('10000000-0000-0000-0000-000000000001', null, 'CNC_VMC', 'CNC Vertical Machining Center', 'Multi-axis milling and precision engineering centers', 70, 82, 4.2, 6.8),
  ('10000000-0000-0000-0000-000000000002', null, 'CNC_LATHE', 'CNC Turning Lathe', 'High-speed turning and cylindrical component machining', 68, 80, 4.0, 6.5),
  ('10000000-0000-0000-0000-000000000003', null, 'INJ_MOULD', 'Injection Moulding Press', 'Hydraulic & electric thermoplastic moulding machines', 210, 235, 3.8, 6.0),
  ('10000000-0000-0000-0000-000000000004', null, 'HYD_PRESS', 'Hydraulic Stamping Press', 'Sheet metal forming, blanking, and stamping presses', 65, 78, 5.5, 8.2),
  ('10000000-0000-0000-0000-000000000005', null, 'PACK_LINE', 'Automated Packaging Unit', 'Cartoning, sealing, wrapping, and palletizing units', 55, 68, 3.2, 5.5),
  ('10000000-0000-0000-0000-000000000006', null, 'ASSEMBLY', 'Industrial Assembly Station', 'Semi-automated fastening, torque, and test benches', 50, 64, 2.8, 5.0)
on conflict (id) do nothing;

-- 4. Demo Organisations (Two tenants to verify strict RLS isolation)
insert into public.organisations (id, slug, name, industry, registration_number, city, state, country, contact_email, is_demo)
values
  ('20000000-0000-0000-0000-000000000001', 'acme-manufacturing', 'Acme Manufacturing Pvt. Ltd.', 'CNC Machining and Engineering Workshops', 'CIN-U29200MH2018PTC309412', 'Pune', 'Maharashtra', 'India', 'ops@acmemfg.demo', true),
  ('20000000-0000-0000-0000-000000000002', 'bharat-precision', 'Bharat Precision Works Ltd.', 'Automotive Component Manufacturing', 'CIN-U34300TN2016PTC112845', 'Chennai', 'Tamil Nadu', 'India', 'admin@bharatprecision.demo', true)
on conflict (id) do nothing;

-- 5. Subscriptions (demo_test mode)
insert into public.subscriptions (organisation_id, plan_id, status, billing_cycle, mode)
select '20000000-0000-0000-0000-000000000001', id, 'active', 'annual', 'demo_test'
from public.subscription_plans where code = 'enterprise'
on conflict (organisation_id) do nothing;

insert into public.subscriptions (organisation_id, plan_id, status, billing_cycle, mode)
select '20000000-0000-0000-0000-000000000002', id, 'active', 'monthly', 'demo_test'
from public.subscription_plans where code = 'starter'
on conflict (organisation_id) do nothing;

-- 6. Acme Departments
insert into public.departments (id, organisation_id, code, name, description, target_oee, energy_budget_kwh)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'CNC', 'CNC Machining', 'Precision milling and turning bays for automotive housings', 86.0, 18500),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'FAB', 'Metal Fabrication', 'Hydraulic stamping, bending, and weld assemblies', 82.0, 14000),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'MLD', 'Injection Moulding', 'Polymer bracket and enclosure moulding cells', 84.0, 16200),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'PKG', 'Assembly & Packaging', 'Final inspection, assembly, and dispatch line', 90.0, 6800)
on conflict (id) do nothing;

-- 7. Production Lines
insert into public.production_lines (id, organisation_id, department_id, code, name, rated_capacity_per_hour)
values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'LINE-A', 'Precision Cell A', 48),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'LINE-B', 'Turning Cell B', 62),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', 'LINE-C', 'Stamping Line C', 95),
  ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003', 'LINE-D', 'Moulding Line D', 110),
  ('40000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', 'LINE-E', 'Final Pack Line E', 140)
on conflict (id) do nothing;

-- 8. Sample Machines for Acme Manufacturing (explicitly flagged is_demo_data = true)
insert into public.machines (
  id, organisation_id, department_id, production_line_id, category_id,
  machine_code, name, manufacturer, model_number, serial_number,
  purchase_date, installation_date, status, health_score, ideal_cycle_time_sec, rated_power_kw,
  specifications, is_demo_data
)
values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'VMC-01', 'Haas VF-4SS VMC #1', 'Haas Automation', 'VF-4SS', 'HAAS-VF4-2021-881', '2021-03-15', '2021-04-02', 'operational', 94.5, 42, 22.4, '{"axes": 4, "spindle_rpm": 12000, "travel_mm": "1270 x 508 x 635"}'::jsonb, true),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'VMC-02', 'DMG Mori CMX 800V', 'DMG Mori', 'CMX-800V', 'DMG-800V-2022-419', '2022-06-10', '2022-07-05', 'warning', 68.0, 38, 25.0, '{"axes": 3, "spindle_rpm": 15000, "travel_mm": "800 x 560 x 510"}'::jsonb, true),
  ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'LAT-01', 'Mazak Quick Turn 250', 'Yamazaki Mazak', 'QT-250MY', 'MZK-QT25-2020-312', '2020-11-12', '2020-12-01', 'operational', 91.2, 28, 18.5, '{"chuck_mm": 254, "spindle_rpm": 4000, "turret_tools": 12}'::jsonb, true),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004', 'PRS-01', 'Hydraulic Press 250T #1', 'Isgec Heavy Engg', 'IH-250T', 'ISG-250-2019-105', '2019-08-20', '2019-09-18', 'critical', 46.5, 18, 37.0, '{"tonnage": 250, "stroke_mm": 400, "bed_mm": "1400 x 900"}'::jsonb, true),
  ('50000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003', 'IM-01', 'Engel Victory 330/120', 'Engel Austria', 'VC-330/120', 'ENG-330-2023-018', '2023-02-01', '2023-02-22', 'operational', 96.1, 24, 32.0, '{"clamping_force_kn": 1200, "tie_bar_less": true}'::jsonb, true),
  ('50000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000005', 'PKG-01', 'Auto Cartoner Line 1', 'Uhlmann Packaging', 'C-2205', 'UHL-2205-2022-774', '2022-04-08', '2022-05-01', 'idle', 88.4, 10, 9.5, '{"speed_cartons_min": 150, "conveyor_width_mm": 420}'::jsonb, true)
on conflict (id) do nothing;

-- 9. Default Demo Simulator Integration Source
insert into public.integration_sources (organisation_id, name, protocol, status, notes)
values
  ('20000000-0000-0000-0000-000000000001', 'MachineIQ Synthetic Telemetry Engine', 'demo_simulator', 'active_demo', 'Generates seeded, logically consistent industrial demo readings.'),
  ('20000000-0000-0000-0000-000000000001', 'Shop-Floor MQTT Broker (Planned)', 'mqtt', 'pending_configuration', 'Awaiting broker URL and topic mapping for live PLC telemetry.'),
  ('20000000-0000-0000-0000-000000000001', 'Siemens / Fanuc OPC UA Gateway (Planned)', 'opc_ua', 'pending_configuration', 'Adapter blueprint ready; requires on-premise OPC UA gateway.')
on conflict do nothing;
