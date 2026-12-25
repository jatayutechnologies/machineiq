-- =============================================================================
-- MACHINEIQ — Industrial Intelligence SaaS Platform
-- XAMPP / MariaDB / MySQL Complete Schema + Demo Seed Script
-- Import directly in phpMyAdmin: http://localhost/phpmyadmin
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';

CREATE DATABASE IF NOT EXISTS `machineiq` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `machineiq`;

-- =============================================================================
-- 1. TABLE DEFINITIONS (25 NORMALIZED TABLES)
-- =============================================================================

-- Table: subscription_plans
CREATE TABLE IF NOT EXISTS `subscription_plans` (
  `id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `tagline` TEXT NOT NULL,
  `monthly_price_inr` INT NOT NULL DEFAULT 0,
  `annual_price_inr` INT NOT NULL DEFAULT 0,
  `max_machines` INT NOT NULL DEFAULT 10,
  `max_users` INT NOT NULL DEFAULT 5,
  `max_monthly_reports` INT NOT NULL DEFAULT 20,
  `features` LONGTEXT NOT NULL,
  `entitlements` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: roles
CREATE TABLE IF NOT EXISTS `roles` (
  `id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` TEXT NOT NULL,
  `hierarchy_level` INT NOT NULL DEFAULT 10,
  `permissions` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_role_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: organisations
CREATE TABLE IF NOT EXISTS `organisations` (
  `id` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `industry` VARCHAR(140) NOT NULL,
  `registration_number` VARCHAR(80) NULL,
  `address` TEXT NULL,
  `city` VARCHAR(80) NULL,
  `state` VARCHAR(80) NULL,
  `country` VARCHAR(60) NOT NULL DEFAULT 'India',
  `timezone` VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `contact_email` VARCHAR(160) NULL,
  `contact_phone` VARCHAR(40) NULL,
  `is_demo` TINYINT(1) NOT NULL DEFAULT 0,
  `settings` LONGTEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_org_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: profiles
CREATE TABLE IF NOT EXISTS `profiles` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `job_title` VARCHAR(120) NULL,
  `phone` VARCHAR(40) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `default_organisation_id` VARCHAR(64) NOT NULL,
  `is_platform_admin` TINYINT(1) NOT NULL DEFAULT 0,
  `theme_preference` VARCHAR(16) NOT NULL DEFAULT 'light',
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_profile_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: organisation_members
CREATE TABLE IF NOT EXISTS `organisation_members` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NULL,
  `invited_email` VARCHAR(160) NULL,
  `role_id` VARCHAR(64) NOT NULL,
  `role_code` VARCHAR(40) NOT NULL,
  `department_id` VARCHAR(64) NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `joined_at` VARCHAR(40) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_om_org` (`organisation_id`), KEY `idx_om_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: departments
CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(24) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `target_oee` DECIMAL(6,2) NOT NULL DEFAULT 85.00,
  `energy_budget_kwh` DECIMAL(12,2) NOT NULL DEFAULT 10000.00,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_dept_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: production_lines
CREATE TABLE IF NOT EXISTS `production_lines` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `department_id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(24) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `shift_pattern` VARCHAR(60) NOT NULL,
  `rated_capacity_per_hour` DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  `status` VARCHAR(24) NOT NULL DEFAULT 'active',
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pl_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: machine_categories
CREATE TABLE IF NOT EXISTS `machine_categories` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NULL,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `default_temp_warning` DECIMAL(6,2) NOT NULL DEFAULT 70.00,
  `default_temp_critical` DECIMAL(6,2) NOT NULL DEFAULT 82.00,
  `default_vibration_warning` DECIMAL(6,2) NOT NULL DEFAULT 4.20,
  `default_vibration_critical` DECIMAL(6,2) NOT NULL DEFAULT 6.80,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: machines
CREATE TABLE IF NOT EXISTS `machines` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `department_id` VARCHAR(64) NOT NULL,
  `production_line_id` VARCHAR(64) NOT NULL,
  `category_id` VARCHAR(64) NOT NULL,
  `machine_code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `manufacturer` VARCHAR(120) NOT NULL,
  `model_number` VARCHAR(80) NOT NULL,
  `serial_number` VARCHAR(100) NOT NULL,
  `purchase_date` VARCHAR(20) NULL,
  `installation_date` VARCHAR(20) NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'operational',
  `health_score` DECIMAL(6,2) NOT NULL DEFAULT 95.00,
  `ideal_cycle_time_sec` DECIMAL(8,2) NOT NULL DEFAULT 30.00,
  `rated_power_kw` DECIMAL(8,2) NOT NULL DEFAULT 15.00,
  `specifications` LONGTEXT NOT NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `last_maintenance_date` VARCHAR(20) NULL,
  `next_maintenance_date` VARCHAR(20) NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_machines_org` (`organisation_id`), KEY `idx_machines_status` (`organisation_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: simulation_sessions
CREATE TABLE IF NOT EXISTS `simulation_sessions` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `created_by` VARCHAR(64) NULL,
  `name` VARCHAR(140) NOT NULL,
  `scenario` VARCHAR(40) NOT NULL,
  `random_seed` INT NOT NULL,
  `interval_seconds` INT NOT NULL DEFAULT 5,
  `machine_ids` LONGTEXT NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'stopped',
  `ticks_generated` INT NOT NULL DEFAULT 0,
  `started_at` VARCHAR(40) NULL,
  `stopped_at` VARCHAR(40) NULL,
  `notes` TEXT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sim_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: machine_readings
CREATE TABLE IF NOT EXISTS `machine_readings` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NOT NULL,
  `simulation_session_id` VARCHAR(64) NULL,
  `data_source` VARCHAR(32) NOT NULL DEFAULT 'demo_simulation',
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 1,
  `temperature_c` DECIMAL(8,2) NOT NULL,
  `vibration_mm_s` DECIMAL(8,3) NOT NULL,
  `machine_load_pct` DECIMAL(6,2) NOT NULL,
  `operating_speed_rpm` DECIMAL(10,2) NOT NULL,
  `runtime_minutes` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `health_score` DECIMAL(6,2) NOT NULL,
  `energy_kwh` DECIMAL(10,3) NOT NULL,
  `production_output` INT NOT NULL DEFAULT 0,
  `defect_count` INT NOT NULL DEFAULT 0,
  `downtime_minutes` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `recorded_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mr_org_machine` (`organisation_id`, `machine_id`), KEY `idx_mr_time` (`recorded_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: production_orders
CREATE TABLE IF NOT EXISTS `production_orders` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `order_number` VARCHAR(40) NOT NULL,
  `product_name` VARCHAR(160) NOT NULL,
  `product_sku` VARCHAR(60) NOT NULL,
  `department_id` VARCHAR(64) NOT NULL,
  `production_line_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NULL,
  `shift_name` VARCHAR(40) NOT NULL,
  `target_quantity` INT NOT NULL,
  `actual_quantity` INT NOT NULL DEFAULT 0,
  `rejected_quantity` INT NOT NULL DEFAULT 0,
  `priority` VARCHAR(20) NOT NULL DEFAULT 'medium',
  `status` VARCHAR(24) NOT NULL DEFAULT 'scheduled',
  `planned_start` VARCHAR(40) NOT NULL,
  `planned_end` VARCHAR(40) NOT NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `notes` TEXT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_po_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: production_logs
CREATE TABLE IF NOT EXISTS `production_logs` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `production_order_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NULL,
  `operator_name` VARCHAR(120) NOT NULL,
  `shift_name` VARCHAR(40) NOT NULL,
  `units_produced` INT NOT NULL DEFAULT 0,
  `units_rejected` INT NOT NULL DEFAULT 0,
  `runtime_minutes` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `downtime_minutes` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `downtime_reason` VARCHAR(255) NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `logged_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_plog_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: maintenance_work_orders
CREATE TABLE IF NOT EXISTS `maintenance_work_orders` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `work_order_number` VARCHAR(40) NOT NULL,
  `machine_id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `description` TEXT NULL,
  `maintenance_type` VARCHAR(24) NOT NULL,
  `priority` VARCHAR(20) NOT NULL DEFAULT 'medium',
  `status` VARCHAR(24) NOT NULL DEFAULT 'open',
  `assigned_technician_name` VARCHAR(120) NULL,
  `scheduled_date` VARCHAR(20) NOT NULL,
  `completed_date` VARCHAR(20) NULL,
  `estimated_hours` DECIMAL(6,2) NOT NULL DEFAULT 2.00,
  `actual_hours` DECIMAL(6,2) NULL,
  `estimated_cost_inr` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `actual_cost_inr` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `root_cause` TEXT NULL,
  `resolution_notes` TEXT NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mwo_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: maintenance_logs
CREATE TABLE IF NOT EXISTS `maintenance_logs` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `work_order_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NOT NULL,
  `technician_name` VARCHAR(120) NOT NULL,
  `action_taken` TEXT NOT NULL,
  `parts_replaced` VARCHAR(255) NULL,
  `downtime_minutes` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `cost_inr` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `logged_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mlog_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: quality_inspections
CREATE TABLE IF NOT EXISTS `quality_inspections` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `inspection_code` VARCHAR(40) NOT NULL,
  `batch_number` VARCHAR(60) NOT NULL,
  `product_name` VARCHAR(160) NOT NULL,
  `production_order_id` VARCHAR(64) NULL,
  `machine_id` VARCHAR(64) NULL,
  `department_id` VARCHAR(64) NOT NULL,
  `inspector_name` VARCHAR(120) NOT NULL,
  `sample_size` INT NOT NULL,
  `accepted_quantity` INT NOT NULL DEFAULT 0,
  `rejected_quantity` INT NOT NULL DEFAULT 0,
  `defect_category` VARCHAR(140) NULL,
  `severity` VARCHAR(20) NOT NULL DEFAULT 'none',
  `status` VARCHAR(20) NOT NULL,
  `notes` TEXT NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 0,
  `inspected_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_qi_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: energy_readings
CREATE TABLE IF NOT EXISTS `energy_readings` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NULL,
  `department_id` VARCHAR(64) NOT NULL,
  `energy_kwh` DECIMAL(12,3) NOT NULL,
  `peak_demand_kw` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `power_factor` DECIMAL(4,2) NOT NULL DEFAULT 0.92,
  `cost_inr` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `is_abnormal` TINYINT(1) NOT NULL DEFAULT 0,
  `data_source` VARCHAR(32) NOT NULL DEFAULT 'demo_simulation',
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 1,
  `recorded_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_er_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: alerts
CREATE TABLE IF NOT EXISTS `alerts` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NULL,
  `department_id` VARCHAR(64) NULL,
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `severity` VARCHAR(20) NOT NULL,
  `category` VARCHAR(32) NOT NULL,
  `metric_name` VARCHAR(60) NULL,
  `metric_value` DECIMAL(12,3) NULL,
  `threshold_value` DECIMAL(12,3) NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'active',
  `assigned_to_name` VARCHAR(120) NULL,
  `acknowledged_by` VARCHAR(64) NULL,
  `acknowledged_at` VARCHAR(40) NULL,
  `resolved_at` VARCHAR(40) NULL,
  `resolution_notes` TEXT NULL,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 1,
  `triggered_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_alerts_org` (`organisation_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: notifications
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NULL,
  `alert_id` VARCHAR(64) NULL,
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `type` VARCHAR(20) NOT NULL DEFAULT 'info',
  `link_url` VARCHAR(255) NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notif_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: predictions
CREATE TABLE IF NOT EXISTS `predictions` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `machine_id` VARCHAR(64) NOT NULL,
  `model_type` VARCHAR(40) NOT NULL,
  `health_score` DECIMAL(6,2) NOT NULL,
  `failure_risk_pct` DECIMAL(6,2) NOT NULL,
  `estimated_rul_hours` DECIMAL(8,1) NOT NULL,
  `estimated_downtime_hours` DECIMAL(6,2) NOT NULL,
  `priority` VARCHAR(20) NOT NULL,
  `anomalies` LONGTEXT NOT NULL,
  `recommendation` TEXT NOT NULL,
  `explanation` TEXT NOT NULL,
  `is_simulated_data_warning` TINYINT(1) NOT NULL DEFAULT 1,
  `predicted_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pred_org` (`organisation_id`, `machine_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: reports
CREATE TABLE IF NOT EXISTS `reports` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `created_by` VARCHAR(64) NULL,
  `name` VARCHAR(180) NOT NULL,
  `category` VARCHAR(40) NOT NULL,
  `format` VARCHAR(12) NOT NULL,
  `date_from` VARCHAR(20) NULL,
  `date_to` VARCHAR(20) NULL,
  `row_count` INT NOT NULL DEFAULT 0,
  `file_size_bytes` INT NOT NULL DEFAULT 0,
  `is_demo_data` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_rep_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: subscriptions
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `plan_id` VARCHAR(64) NOT NULL,
  `plan_code` VARCHAR(32) NOT NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'trialing',
  `billing_cycle` VARCHAR(20) NOT NULL DEFAULT 'monthly',
  `mode` VARCHAR(24) NOT NULL DEFAULT 'demo_test',
  `current_period_start` VARCHAR(40) NOT NULL,
  `current_period_end` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sub_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: audit_logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NULL,
  `user_id` VARCHAR(64) NULL,
  `user_email` VARCHAR(160) NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(64) NULL,
  `details` LONGTEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: integration_sources
CREATE TABLE IF NOT EXISTS `integration_sources` (
  `id` VARCHAR(64) NOT NULL,
  `organisation_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `protocol` VARCHAR(32) NOT NULL,
  `endpoint_url` VARCHAR(255) NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'pending_configuration',
  `last_sync_at` VARCHAR(40) NULL,
  `notes` TEXT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_int_org` (`organisation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: demo_requests
CREATE TABLE IF NOT EXISTS `demo_requests` (
  `id` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `work_email` VARCHAR(160) NOT NULL,
  `company_name` VARCHAR(160) NOT NULL,
  `industry` VARCHAR(140) NOT NULL,
  `machine_count_range` VARCHAR(40) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `message` TEXT NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'new',
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 2. SEED DATA (Acme Manufacturing Pvt. Ltd. + Bharat Precision Works Ltd.)
-- All seeded demo users share password: MachineIQ@2026
-- =============================================================================

-- Seed: subscription_plans (3 rows)
DELETE FROM `subscription_plans`;
INSERT INTO `subscription_plans` (`id`, `code`, `name`, `tagline`, `monthly_price_inr`, `annual_price_inr`, `max_machines`, `max_users`, `max_monthly_reports`, `features`, `entitlements`) VALUES
('plan-starter', 'starter', 'Starter', 'Essential visibility for small machining & job-shop units', 4999, 49990, 10, 5, 20, '["Executive Dashboard","Machine & Asset Registry (up to 10)","Production Order Tracking","Up to 5 Team Members","Standard CSV Reports","Demo Simulation Engine"]', '{"predictive_maintenance":false,"maintenance_management":false,"oee_analytics":false,"what_if_simulator":false,"custom_roles":false,"integrations":false,"advanced_reports":false}'),
('plan-professional', 'professional', 'Professional', 'Operational intelligence for growing SME factories', 14999, 149990, 50, 25, 200, '["All Starter Features","OEE & Performance Analytics","Predictive Maintenance Intelligence","Maintenance Work Orders & Calendar","Energy & Quality Management","What-If Scenario Simulator","PDF, CSV & Excel Report Exports"]', '{"predictive_maintenance":true,"maintenance_management":true,"oee_analytics":true,"what_if_simulator":true,"custom_roles":false,"integrations":false,"advanced_reports":true}'),
('plan-enterprise', 'enterprise', 'Enterprise', 'Multi-plant governance, custom RBAC & gateway integrations', 39999, 399990, 500, 250, 2000, '["All Professional Features","Multi-Organisation Governance","Custom Roles & Granular Permissions","Gateway Architecture (MQTT / OPC UA / Modbus)","Higher Usage Limits & SLA","Dedicated Priority Support"]', '{"predictive_maintenance":true,"maintenance_management":true,"oee_analytics":true,"what_if_simulator":true,"custom_roles":true,"integrations":true,"advanced_reports":true}');

-- Seed: roles (8 rows)
DELETE FROM `roles`;
INSERT INTO `roles` (`id`, `code`, `name`, `description`, `hierarchy_level`, `permissions`) VALUES
('role-super-admin', 'platform_super_admin', 'Platform Super Admin', 'Full platform-wide SaaS governance across all tenant organisations', 100, '["*"]'),
('role-owner', 'organisation_owner', 'Organisation Owner', 'Full ownership of organisation settings, billing, users, and assets', 90, '["org:*","billing:*","users:*","machines:*","production:*","maintenance:*","analytics:*","reports:*","simulation:*"]'),
('role-admin', 'organisation_admin', 'Organisation Admin', 'Manage users, departments, assets, and operational configurations', 80, '["org:write","users:*","machines:*","production:*","maintenance:*","analytics:*","reports:*","simulation:*"]'),
('role-ops', 'operations_manager', 'Operations Manager', 'Oversee production, OEE, energy, quality, alerts, and reporting', 70, '["machines:*","production:*","maintenance:read","analytics:*","reports:*","alerts:*","simulation:*"]'),
('role-prod', 'production_manager', 'Production Manager', 'Manage production orders, shifts, schedules, and quality logs', 60, '["machines:read","production:*","quality:*","analytics:read","reports:read"]'),
('role-maint', 'maintenance_manager', 'Maintenance Manager', 'Manage work orders, preventive schedules, and predictive alerts', 60, '["machines:*","maintenance:*","alerts:*","predictions:*","reports:read"]'),
('role-operator', 'operator', 'Operator', 'Log shift output, acknowledge machine alerts, and inspect assets', 40, '["machines:read","production:log","quality:log","alerts:ack"]'),
('role-viewer', 'viewer', 'Viewer', 'Read-only access to dashboards, analytics, and exported reports', 20, '["dashboard:read","machines:read","analytics:read","reports:read"]');

-- Seed: organisations (2 rows)
DELETE FROM `organisations`;
INSERT INTO `organisations` (`id`, `slug`, `name`, `industry`, `registration_number`, `address`, `city`, `state`, `country`, `timezone`, `currency`, `contact_email`, `contact_phone`, `is_demo`, `settings`, `created_at`, `updated_at`) VALUES
('20000000-0000-0000-0000-000000000001', 'acme-manufacturing', 'Acme Manufacturing Pvt. Ltd.', 'CNC Machining and Engineering Workshops', 'CIN-U29200MH2018PTC309412', 'Plot B-14, Chakan Industrial Area Phase II', 'Pune', 'Maharashtra', 'India', 'Asia/Kolkata', 'INR', 'ops@acmemfg.demo', '+91 20 6721 4800', 1, '{"oee_target":85,"energy_cost_per_kwh":8.5,"shift_hours":8,"downtime_cost_per_hour":4500,"availability_target":90,"performance_target":95,"quality_target":99,"temp_warning_c":70,"temp_critical_c":82,"vibration_warning_mm_s":4.2,"vibration_critical_mm_s":6.8}', '2026-11-25T04:37:52.933Z', '2026-12-25T04:37:52.932Z'),
('20000000-0000-0000-0000-000000000002', 'bharat-precision', 'Bharat Precision Works Ltd.', 'Automotive Component Manufacturing', 'CIN-U34300TN2016PTC112845', 'SIPCOT Industrial Park, Oragadam', 'Chennai', 'Tamil Nadu', 'India', 'Asia/Kolkata', 'INR', 'admin@bharatprecision.demo', '+91 44 4812 9100', 1, '{"oee_target":84,"energy_cost_per_kwh":8.2,"shift_hours":8,"downtime_cost_per_hour":4000,"availability_target":89,"performance_target":94,"quality_target":98.5,"temp_warning_c":72,"temp_critical_c":84,"vibration_warning_mm_s":4.5,"vibration_critical_mm_s":7}', '2026-11-30T04:37:52.933Z', '2026-12-25T04:37:52.932Z');

-- Seed: profiles (7 rows)
DELETE FROM `profiles`;
INSERT INTO `profiles` (`id`, `email`, `full_name`, `job_title`, `phone`, `password_hash`, `default_organisation_id`, `is_platform_admin`, `theme_preference`, `created_at`, `updated_at`) VALUES
('user-superadmin', 'superadmin@machineiq.demo', 'Arjun Mehta', 'Platform Operations Director', '+91 98200 10001', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 1, 'light', '2026-11-26T00:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-acme-owner', 'owner@acmemfg.demo', 'Rajesh Kulkarni', 'Managing Director', '+91 98220 20011', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 0, 'light', '2026-11-26T20:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-acme-ops', 'ops@acmemfg.demo', 'Priya Deshmukh', 'Head of Operations', '+91 98220 20022', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 0, 'light', '2026-11-28T02:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-acme-maint', 'maintenance@acmemfg.demo', 'Vikram Nair', 'Maintenance Lead', '+91 98220 20033', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 0, 'light', '2026-11-28T12:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-acme-prod', 'production@acmemfg.demo', 'Sneha Joshi', 'Production Planning Lead', '+91 98220 20044', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 0, 'light', '2026-11-28T22:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-acme-operator', 'operator@acmemfg.demo', 'Ramesh Yadav', 'Senior CNC Operator', '+91 98220 20055', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000001', 0, 'light', '2026-11-29T08:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('user-bharat-owner', 'owner@bharatprecision.demo', 'Karthik Subramanian', 'Plant Head', '+91 98400 30011', '7a1093dfa05786037135529ca2645d36:310b854a66329ce15c36d1d5d46c3ff292a00cdd5a0a8e736ea412f9ed5ba6edd5ac1c182f0d86ef4ca3ad53c1e6721297533ed5e927b02de43aace2824efd9f', '20000000-0000-0000-0000-000000000002', 0, 'light', '2026-12-01T00:37:53.013Z', '2026-12-25T04:37:52.932Z');

-- Seed: organisation_members (7 rows)
DELETE FROM `organisation_members`;
INSERT INTO `organisation_members` (`id`, `organisation_id`, `user_id`, `invited_email`, `role_id`, `role_code`, `department_id`, `status`, `joined_at`, `created_at`) VALUES
('mem-1', '20000000-0000-0000-0000-000000000001', 'user-superadmin', NULL, 'role-super-admin', 'platform_super_admin', NULL, 'active', '2026-11-26T00:37:53.013Z', '2026-11-26T00:37:53.013Z'),
('mem-2', '20000000-0000-0000-0000-000000000001', 'user-acme-owner', NULL, 'role-owner', 'organisation_owner', NULL, 'active', '2026-11-26T20:37:53.013Z', '2026-11-26T20:37:53.013Z'),
('mem-3', '20000000-0000-0000-0000-000000000001', 'user-acme-ops', NULL, 'role-ops', 'operations_manager', 'dept-cnc', 'active', '2026-11-28T02:37:53.013Z', '2026-11-28T02:37:53.013Z'),
('mem-4', '20000000-0000-0000-0000-000000000001', 'user-acme-maint', NULL, 'role-maint', 'maintenance_manager', NULL, 'active', '2026-11-28T12:37:53.013Z', '2026-11-28T12:37:53.013Z'),
('mem-5', '20000000-0000-0000-0000-000000000001', 'user-acme-prod', NULL, 'role-prod', 'production_manager', 'dept-cnc', 'active', '2026-11-28T22:37:53.013Z', '2026-11-28T22:37:53.013Z'),
('mem-6', '20000000-0000-0000-0000-000000000001', 'user-acme-operator', NULL, 'role-operator', 'operator', 'dept-cnc', 'active', '2026-11-29T08:37:53.013Z', '2026-11-29T08:37:53.013Z'),
('mem-7', '20000000-0000-0000-0000-000000000002', 'user-bharat-owner', NULL, 'role-owner', 'organisation_owner', 'dept-bp-turn', 'active', '2026-12-01T00:37:53.013Z', '2026-12-01T00:37:53.013Z');

-- Seed: departments (5 rows)
DELETE FROM `departments`;
INSERT INTO `departments` (`id`, `organisation_id`, `code`, `name`, `description`, `target_oee`, `energy_budget_kwh`, `created_at`) VALUES
('dept-cnc', '20000000-0000-0000-0000-000000000001', 'CNC', 'CNC Machining', 'Precision milling and turning bays for automotive housings', 86, 18500, '2026-11-26T00:37:53.013Z'),
('dept-fab', '20000000-0000-0000-0000-000000000001', 'FAB', 'Metal Fabrication', 'Hydraulic stamping, bending, and structural assemblies', 82, 14000, '2026-11-26T00:37:53.013Z'),
('dept-mld', '20000000-0000-0000-0000-000000000001', 'MLD', 'Injection Moulding', 'Polymer bracket and enclosure moulding cells', 84, 16200, '2026-11-26T00:37:53.013Z'),
('dept-pkg', '20000000-0000-0000-0000-000000000001', 'PKG', 'Assembly & Packaging', 'Final torque inspection, assembly, and dispatch line', 90, 6800, '2026-11-26T00:37:53.013Z'),
('dept-bp-turn', '20000000-0000-0000-0000-000000000002', 'TRN', 'Precision Turning', 'Isolated Tenant B turning bay', 85, 11000, '2026-12-01T00:37:53.013Z');

-- Seed: production_lines (6 rows)
DELETE FROM `production_lines`;
INSERT INTO `production_lines` (`id`, `organisation_id`, `department_id`, `code`, `name`, `shift_pattern`, `rated_capacity_per_hour`, `status`, `created_at`) VALUES
('line-a', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'LINE-A', 'Precision Cell A', '3-Shift Continuous (8h)', 48, 'active', '2026-11-26T00:37:53.013Z'),
('line-b', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'LINE-B', 'Turning Cell B', '3-Shift Continuous (8h)', 62, 'active', '2026-11-26T00:37:53.013Z'),
('line-c', '20000000-0000-0000-0000-000000000001', 'dept-fab', 'LINE-C', 'Stamping Line C', '2-Shift (8h)', 95, 'maintenance', '2026-11-26T00:37:53.013Z'),
('line-d', '20000000-0000-0000-0000-000000000001', 'dept-mld', 'LINE-D', 'Moulding Line D', '3-Shift Continuous (8h)', 110, 'active', '2026-11-26T00:37:53.013Z'),
('line-e', '20000000-0000-0000-0000-000000000001', 'dept-pkg', 'LINE-E', 'Final Pack Line E', '2-Shift (8h)', 140, 'active', '2026-11-26T00:37:53.013Z'),
('line-bp-1', '20000000-0000-0000-0000-000000000002', 'dept-bp-turn', 'BP-L1', 'Bharat Shaft Line 1', '2-Shift (8h)', 55, 'active', '2026-12-01T00:37:53.013Z');

-- Seed: machine_categories (6 rows)
DELETE FROM `machine_categories`;
INSERT INTO `machine_categories` (`id`, `organisation_id`, `code`, `name`, `description`, `default_temp_warning`, `default_temp_critical`, `default_vibration_warning`, `default_vibration_critical`) VALUES
('cat-vmc', NULL, 'CNC_VMC', 'CNC Vertical Machining Center', 'Multi-axis milling and precision engineering centers', 70, 82, 4.2, 6.8),
('cat-lathe', NULL, 'CNC_LATHE', 'CNC Turning Lathe', 'High-speed turning and cylindrical component machining', 68, 80, 4, 6.5),
('cat-mould', NULL, 'INJ_MOULD', 'Injection Moulding Press', 'Hydraulic & electric thermoplastic moulding machines', 210, 235, 3.8, 6),
('cat-press', NULL, 'HYD_PRESS', 'Hydraulic Stamping Press', 'Sheet metal forming, blanking, and stamping presses', 65, 78, 5.2, 7.8),
('cat-pack', NULL, 'PACK_LINE', 'Automated Packaging Unit', 'Cartoning, sealing, wrapping, and palletizing units', 55, 68, 3.2, 5.5),
('cat-asm', NULL, 'ASSEMBLY', 'Industrial Assembly Station', 'Semi-automated fastening, torque, and test benches', 50, 64, 2.8, 5);

-- Seed: machines (10 rows)
DELETE FROM `machines`;
INSERT INTO `machines` (`id`, `organisation_id`, `department_id`, `production_line_id`, `category_id`, `machine_code`, `name`, `manufacturer`, `model_number`, `serial_number`, `purchase_date`, `installation_date`, `status`, `health_score`, `ideal_cycle_time_sec`, `rated_power_kw`, `specifications`, `is_demo_data`, `last_maintenance_date`, `next_maintenance_date`, `created_at`, `updated_at`) VALUES
('m-vmc-01', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'line-a', 'cat-vmc', 'VMC-01', 'Haas VF-4SS VMC #1', 'Haas Automation', 'VF-4SS', 'HAAS-VF4-2021-881', '2021-03-15', '2021-04-02', 'operational', 94.2, 42, 22.4, '{"axes":4,"spindle_rpm":12000,"travel_mm":"1270 x 508 x 635","controller":"Haas NGC"}', 1, '2026-12-07', '2027-01-06', '2026-11-26T20:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-vmc-02', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'line-a', 'cat-vmc', 'VMC-02', 'DMG Mori CMX 800V', 'DMG Mori', 'CMX-800V', 'DMG-800V-2022-419', '2022-06-10', '2022-07-05', 'warning', 68.5, 38, 25, '{"axes":3,"spindle_rpm":15000,"travel_mm":"800 x 560 x 510","controller":"Siemens 840D"}', 1, '2026-11-13', '2026-12-27', '2026-11-26T20:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-lat-01', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'line-b', 'cat-lathe', 'LAT-01', 'Mazak Quick Turn 250', 'Yamazaki Mazak', 'QT-250MY', 'MZK-QT25-2020-312', '2020-11-12', '2020-12-01', 'operational', 91.4, 28, 18.5, '{"chuck_mm":254,"spindle_rpm":4000,"turret_tools":12}', 1, '2026-12-14', '2027-01-13', '2026-11-26T20:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-lat-02', '20000000-0000-0000-0000-000000000001', 'dept-cnc', 'line-b', 'cat-lathe', 'LAT-02', 'ACE Micromatic LT-20C', 'ACE Designers', 'LT-20C', 'ACE-LT20-2023-511', '2023-01-19', '2023-02-04', 'operational', 96, 25, 15, '{"chuck_mm":200,"spindle_rpm":4500,"controller":"Fanuc 0i-TF"}', 1, '2026-12-17', '2027-01-16', '2026-11-27T16:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-prs-01', '20000000-0000-0000-0000-000000000001', 'dept-fab', 'line-c', 'cat-press', 'PRS-01', 'Hydraulic Press 250T #1', 'Isgec Heavy Engg', 'IH-250T', 'ISG-250-2019-105', '2019-08-20', '2019-09-18', 'critical', 48.2, 18, 37, '{"tonnage":250,"spindle_rpm":1450,"stroke_mm":400}', 1, '2026-10-22', '2026-12-23', '2026-11-26T20:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-prs-02', '20000000-0000-0000-0000-000000000001', 'dept-fab', 'line-c', 'cat-press', 'PRS-02', 'Komatsu Servo Press 160T', 'Komatsu Industries', 'H1F160', 'KMT-160-2021-224', '2021-10-04', '2021-11-10', 'maintenance', 79, 16, 29, '{"tonnage":160,"spindle_rpm":1200,"stroke_mm":280}', 1, '2026-12-25', '2027-01-24', '2026-11-27T16:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-im-01', '20000000-0000-0000-0000-000000000001', 'dept-mld', 'line-d', 'cat-mould', 'IM-01', 'Engel Victory 330/120', 'Engel Austria', 'VC-330/120', 'ENG-330-2023-018', '2023-02-01', '2023-02-22', 'operational', 95.3, 24, 32, '{"clamping_force_kn":1200,"spindle_rpm":1800,"tie_bar_less":true}', 1, '2026-12-11', '2027-01-10', '2026-11-27T16:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-pkg-01', '20000000-0000-0000-0000-000000000001', 'dept-pkg', 'line-e', 'cat-pack', 'PKG-01', 'Auto Cartoner Line 1', 'Uhlmann Packaging', 'C-2205', 'UHL-2205-2022-774', '2022-04-08', '2022-05-01', 'idle', 88.4, 10, 9.5, '{"speed_cartons_min":150,"spindle_rpm":1100,"conveyor_width_mm":420}', 1, '2026-12-04', '2027-01-03', '2026-11-27T16:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-asm-01', '20000000-0000-0000-0000-000000000001', 'dept-pkg', 'line-e', 'cat-asm', 'ASM-01', 'Torque Assembly Cell #1', 'Atlas Copco', 'PF-6000', 'ATC-PF6-2023-902', '2023-07-12', '2023-08-01', 'operational', 97.1, 14, 6.2, '{"spindle_rpm":900,"max_torque_nm":85}', 1, '2026-12-19', '2027-01-18', '2026-11-28T02:37:53.013Z', '2026-12-25T04:37:52.932Z'),
('m-bp-01', '20000000-0000-0000-0000-000000000002', 'dept-bp-turn', 'line-bp-1', 'cat-lathe', 'BP-LAT-01', 'Bharat CNC Shaft Lathe #1', 'LMW Machine Tool', 'LL20T', 'LMW-BP-2022-001', NULL, NULL, 'operational', 93, 32, 16, '{"chuck_mm":210,"spindle_rpm":4000}', 1, NULL, NULL, '2026-12-01T00:37:53.013Z', '2026-12-25T04:37:52.932Z');

-- Seed: simulation_sessions (1 rows)
DELETE FROM `simulation_sessions`;
INSERT INTO `simulation_sessions` (`id`, `organisation_id`, `created_by`, `name`, `scenario`, `random_seed`, `interval_seconds`, `machine_ids`, `status`, `ticks_generated`, `started_at`, `stopped_at`, `notes`, `created_at`) VALUES
('sim-seed-01', '20000000-0000-0000-0000-000000000001', 'user-acme-ops', 'Baseline 24h Shop-Floor Run', 'normal_operation', 202601, 5, '["m-vmc-01","m-vmc-02","m-lat-01","m-lat-02","m-prs-01","m-prs-02","m-im-01","m-pkg-01","m-asm-01"]', 'completed', 16, '2026-12-24T04:37:53.013Z', '2026-12-25T03:37:53.013Z', 'Initial seeded historical demonstration run across all Acme Manufacturing machines.', '2026-12-24T04:37:53.013Z');

-- Seed: machine_readings (150 rows)
DELETE FROM `machine_readings`;
INSERT INTO `machine_readings` (`id`, `organisation_id`, `machine_id`, `simulation_session_id`, `data_source`, `is_demo_data`, `temperature_c`, `vibration_mm_s`, `machine_load_pct`, `operating_speed_rpm`, `runtime_minutes`, `health_score`, `energy_kwh`, `production_output`, `defect_count`, `downtime_minutes`, `recorded_at`) VALUES
('93f6fd2d-0fc5-419a-9781-637ecc55bc58', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 55.38, 2.191, 74.64, 10706, 90, 94.23, 27.475, 97, 2, 0, '2026-12-24T04:37:53.013Z'),
('3e654995-9591-4870-a495-f09de5e0b934', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 54.19, 2.126, 65.55, 10753, 90, 94.22, 25.728, 84, 1, 0, '2026-12-24T06:07:53.015Z'),
('a5759d97-7837-4399-99a3-68934cf97462', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 53.94, 1.821, 76.28, 10891, 90, 93.79, 26.741, 100, 1, 0, '2026-12-24T07:37:53.015Z'),
('0268a5c8-c27b-4975-bb84-ddeefff5f475', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 55.08, 2.11, 71.55, 10859, 90, 94.27, 26.403, 89, 1, 0, '2026-12-24T09:07:53.015Z'),
('31b84583-d278-487b-a0be-3fb78a3eb7ea', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 53.39, 1.921, 75.27, 10595, 90, 94.36, 28.142, 99, 2, 0, '2026-12-24T10:37:53.023Z'),
('a57aded0-6bdb-4a4b-ac45-9341392c42e2', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 53.28, 2.569, 65.49, 10619, 90, 94.4, 25.185, 86, 1, 0, '2026-12-24T12:07:53.023Z'),
('d45da8da-3bcc-4cfa-ac91-f47210fa1e4e', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 55.72, 1.727, 66.7, 10654, 90, 94.47, 25.795, 91, 2, 0, '2026-12-24T13:37:53.023Z'),
('483db917-fcf3-40a6-aef9-88cd6c7e7df1', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 56.77, 2.195, 77.48, 10360, 90, 94.49, 28.712, 100, 1, 0, '2026-12-24T15:07:53.023Z'),
('515ea4a3-3dea-431d-b0df-9acb7c6639ac', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 58.85, 2.397, 76.42, 9991, 90, 93.9, 26.792, 96, 2, 0, '2026-12-24T16:37:53.023Z'),
('24aa2360-ab6b-4679-97de-66da7ba0374e', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 56.32, 2.149, 66.56, 10976, 90, 94.48, 25.924, 91, 2, 0, '2026-12-24T18:07:53.023Z'),
('7d349293-8a95-493d-b12f-8cbef0569f0c', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 58.87, 1.837, 65.83, 10175, 90, 93.88, 25.254, 81, 1, 0, '2026-12-24T19:37:53.023Z'),
('b5c9fc7b-63da-466e-8787-e7ec41306a0a', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 57.56, 2.028, 71.35, 10343, 90, 94.57, 26.639, 94, 2, 0, '2026-12-24T21:07:53.024Z'),
('f4045389-3762-4c32-a190-af8d0ef4dc7d', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 56.11, 2.348, 74.47, 10655, 90, 94.28, 27.202, 99, 2, 0, '2026-12-24T22:37:53.024Z'),
('3db1329a-0caf-4ba5-8f43-fd11eee2119a', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 53.43, 1.85, 79.19, 10292, 90, 93.94, 27.849, 101, 1, 0, '2026-12-25T00:07:53.024Z'),
('57e32aea-fa1b-4f3b-a72a-4d6c189c397b', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 54.92, 1.791, 72.7, 10886, 90, 94.41, 27.507, 92, 1, 0, '2026-12-25T01:37:53.024Z'),
('b997451b-9180-44d2-9ac7-123dff9b4c9a', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'sim-seed-01', 'demo_simulation', 1, 58.85, 2.311, 78.08, 11117, 90, 93.89, 28.729, 105, 1, 0, '2026-12-25T03:07:53.025Z'),
('bf32a6ab-2607-4092-ad03-f43a08f39130', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 62.5, 7.479, 84.63, 11828, 90, 60.95, 34.006, 116, 8, 0, '2026-12-24T04:37:53.025Z'),
('d9591358-5e53-47ed-8427-35c3a1e43989', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 64.92, 7.923, 88.43, 12931, 90, 60.99, 34.863, 123, 9, 0, '2026-12-24T06:07:53.025Z'),
('3be6367f-661a-4a2e-ae76-a34a70c8c43e', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 63.1, 7.202, 79.96, 12703, 90, 58.92, 33.12, 114, 9, 0, '2026-12-24T07:37:53.025Z'),
('ff96cebc-4b1b-4a13-9875-ccb398a6cc51', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 62.55, 7.734, 74.45, 11630, 90, 56.55, 30.082, 99, 7, 0, '2026-12-24T09:07:53.025Z'),
('2145223b-f25b-455f-a9cc-6fd6981b3ae5', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 64.86, 8.359, 81.87, 11727, 90, 54.84, 33.247, 123, 10, 0, '2026-12-24T10:37:53.025Z'),
('a6adf615-4b9f-4c9f-8623-13195c0d94ca', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 63.99, 8.796, 81.48, 11502, 90, 53.35, 32.511, 114, 9, 0, '2026-12-24T12:07:53.025Z'),
('7f42abe5-e1dc-4fde-a3cb-f37b3fbe46dd', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 61.55, 8.352, 76.06, 11196, 90, 52.7, 30.475, 109, 8, 0, '2026-12-24T13:37:53.025Z'),
('7c969bf4-75f4-466c-aa3b-77dc2128690b', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 63.59, 9.337, 76.76, 10675, 90, 51.3, 30.569, 108, 8, 0, '2026-12-24T15:07:53.025Z'),
('d5ee9a14-a861-4f56-a21a-84b34667a16f', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 63.87, 8.92, 76.18, 12517, 90, 49.25, 31.36, 113, 9, 0, '2026-12-24T16:37:53.025Z'),
('0adaa581-d533-4883-8b52-b677610e0bee', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 66.09, 9.838, 74.91, 11374, 90, 48.61, 30.011, 99, 8, 0, '2026-12-24T18:07:53.025Z'),
('52414c3b-7f32-4dca-8968-f771408c5f4b', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 62.59, 10.059, 82.85, 10787, 90, 45.36, 33.787, 123, 9, 0, '2026-12-24T19:37:53.025Z'),
('480e6dfc-7626-4797-8845-59f4cb6f5508', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 67.15, 9.902, 75.77, 13094, 90, 45.33, 31.926, 111, 9, 0, '2026-12-24T21:07:53.025Z'),
('915e97a0-22df-497e-bd15-9ebb5a659896', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 63.75, 9.689, 83.35, 13079, 90, 43.62, 33.902, 118, 10, 0, '2026-12-24T22:37:53.026Z'),
('1fbebc15-315e-4df6-8f39-d87f2046c088', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 62.38, 10.069, 80.04, 12733, 90, 41.62, 32.1, 113, 9, 0, '2026-12-25T00:07:53.026Z'),
('15a0bfe6-f8b7-4cd2-846d-a69000d5a576', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 66.74, 10.316, 77.56, 12007, 90, 40.46, 31.172, 102, 8, 0, '2026-12-25T01:37:53.026Z'),
('ac320f53-016c-43de-87b0-5ae7073fe614', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'sim-seed-01', 'demo_simulation', 1, 61.02, 10.446, 86.17, 11933, 90, 37.62, 34.839, 117, 8, 0, '2026-12-25T03:07:53.026Z'),
('f2474d03-47d5-409f-9820-18f2a3cbda1c', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 57.79, 2.271, 73.84, 3453, 90, 90.74, 22.846, 132, 2, 0, '2026-12-24T04:37:53.026Z'),
('661166e7-0da9-4533-98de-277f2d53fa3b', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 55.16, 1.904, 64.8, 3475, 90, 90.8, 20.13, 131, 2, 0, '2026-12-24T06:07:53.026Z'),
('175f1868-3f30-4f69-a810-8efb14210f9d', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 53.23, 2.081, 75.35, 3408, 90, 90.94, 23.393, 150, 2, 0, '2026-12-24T07:37:53.026Z'),
('36a7493c-b9b8-40e6-9e66-a943ba158583', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 56.12, 1.958, 79.65, 3379, 90, 91.96, 24.254, 145, 2, 0, '2026-12-24T09:07:53.026Z'),
('ac9c339c-34fe-4acd-a9d2-fbc5561f5132', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.29, 2.031, 76.18, 3396, 90, 92.04, 23.562, 147, 2, 0, '2026-12-24T10:37:53.026Z'),
('d0f85dbe-ca0d-48a5-a711-f6ab5c2f8102', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 58.31, 1.981, 70.56, 3476, 90, 91.06, 21.068, 126, 2, 0, '2026-12-24T12:07:53.026Z'),
('876b50db-9604-4f03-8507-8546613c9e4e', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 53.54, 1.738, 77.48, 3338, 90, 92.08, 22.674, 140, 3, 0, '2026-12-24T13:37:53.026Z'),
('2dbb66f0-80ad-4eb1-a10f-8eacba300a1a', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 57.72, 2.319, 76.16, 3399, 90, 92.01, 23.359, 140, 2, 0, '2026-12-24T15:07:53.026Z');
INSERT INTO `machine_readings` (`id`, `organisation_id`, `machine_id`, `simulation_session_id`, `data_source`, `is_demo_data`, `temperature_c`, `vibration_mm_s`, `machine_load_pct`, `operating_speed_rpm`, `runtime_minutes`, `health_score`, `energy_kwh`, `production_output`, `defect_count`, `downtime_minutes`, `recorded_at`) VALUES
('d2ce41c6-c593-44c2-a92f-b89d88faee25', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 56, 2.305, 68.08, 3694, 90, 91.5, 21.35, 126, 3, 0, '2026-12-24T16:37:53.026Z'),
('3d8e5f94-e769-4687-b682-a60d032f6e76', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.18, 2.054, 79.58, 3414, 90, 91.43, 24.653, 159, 2, 0, '2026-12-24T18:07:53.026Z'),
('4962122c-1933-46b7-86ab-21f14eb05dd4', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.48, 1.771, 68.89, 3614, 90, 90.88, 21.732, 133, 3, 0, '2026-12-24T19:37:53.026Z'),
('ffbf9c5b-f813-4515-a256-66057e50fd47', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 56.2, 1.963, 68.89, 3347, 90, 91.38, 21.219, 126, 2, 0, '2026-12-24T21:07:53.026Z'),
('b2afdba0-5cc3-4941-89fd-4e7fc980a575', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.88, 2.304, 79.6, 3624, 90, 90.81, 23, 156, 2, 0, '2026-12-24T22:37:53.026Z'),
('33841358-3d76-4bab-8f50-0ca950ddaf70', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.58, 1.615, 68.37, 3532, 90, 90.96, 20.43, 138, 3, 0, '2026-12-25T00:07:53.026Z'),
('86a70918-d2ef-4fd5-b320-b19809abc996', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 53.25, 2.522, 78.51, 3708, 90, 90.88, 23.113, 151, 3, 0, '2026-12-25T01:37:53.026Z'),
('e7905cd9-835b-4436-a062-ebaf1802c98f', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'sim-seed-01', 'demo_simulation', 1, 54.85, 1.961, 75.17, 3517, 90, 91.86, 22.24, 145, 3, 0, '2026-12-25T03:07:53.026Z'),
('56b8084c-e2d9-4c56-a174-3167a8b23537', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 56.33, 1.687, 71.65, 4173, 90, 96.26, 17.37, 148, 2, 0, '2026-12-24T04:37:53.026Z'),
('4c1cd54a-cea1-47cf-a0c1-de2be42cdffa', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 53.4, 2.353, 67.02, 4161, 90, 95.98, 16.33, 153, 2, 0, '2026-12-24T06:07:53.026Z'),
('b767d0df-751d-4805-8459-2227177a1fdd', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 53.76, 2.399, 76.54, 4016, 90, 96.45, 18.322, 159, 3, 0, '2026-12-24T07:37:53.026Z'),
('0b93c974-5ea9-49b5-b800-8b42cfe3d22b', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 54.44, 2.415, 72.64, 3810, 90, 95.81, 18.258, 150, 1, 0, '2026-12-24T09:07:53.026Z'),
('825879fa-ecc4-4251-b387-bc78909abef3', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 54.7, 2.527, 66.5, 4171, 90, 96.58, 16.227, 151, 3, 0, '2026-12-24T10:37:53.026Z'),
('2f78d5ea-6970-439e-873e-8227ac76760b', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 57.13, 1.732, 74.48, 4098, 90, 96.67, 18.934, 170, 2, 0, '2026-12-24T12:07:53.026Z'),
('dcaf4736-7ed8-45ea-a727-a1fdedeb721a', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 53.26, 1.779, 71.9, 3909, 90, 95.54, 18.244, 154, 2, 0, '2026-12-24T13:37:53.026Z'),
('06834cfe-94cf-4986-a058-967bfedad6e0', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 56.35, 2.566, 65.61, 4113, 90, 96.55, 16.056, 143, 3, 0, '2026-12-24T15:07:53.026Z'),
('64733272-26c3-43b7-a1ff-58e0661d8b79', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 53.35, 2.396, 65.14, 4103, 90, 95.8, 15.887, 137, 3, 0, '2026-12-24T16:37:53.026Z'),
('65f7fa12-5045-4e16-9d81-2130056dc446', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 54.25, 2.375, 76.79, 4091, 90, 96.49, 18.213, 165, 1, 0, '2026-12-24T18:07:53.026Z'),
('b65c33a4-ddfe-47bd-8da8-8b4588f9f68f', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 58.9, 1.703, 75.98, 3747, 90, 95.55, 18.168, 163, 2, 0, '2026-12-24T19:37:53.026Z'),
('1a248f76-c57f-41b1-a264-5d37bff8eb06', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 53.99, 2.284, 75.36, 4086, 90, 96.43, 18.595, 174, 4, 0, '2026-12-24T21:07:53.026Z'),
('4cc1e5c7-4c9f-43ff-b8bd-00a0f3b98cfa', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 55.82, 1.872, 77.9, 3932, 90, 96.69, 18.894, 165, 2, 0, '2026-12-24T22:37:53.026Z'),
('b81c0479-6672-471d-98c2-fcbf4e929cca', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 58.76, 2.227, 77.58, 3885, 90, 95.71, 19.303, 168, 3, 0, '2026-12-25T00:07:53.027Z'),
('30823a33-4757-4aef-938b-e7a6ad0a5981', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 57.99, 2.573, 79.7, 3752, 90, 95.78, 19.211, 169, 2, 0, '2026-12-25T01:37:53.027Z'),
('ec814dc0-23ab-4d55-bec3-e0cadfdea8ed', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'sim-seed-01', 'demo_simulation', 1, 56.63, 2.364, 64.74, 3936, 90, 95.82, 16.564, 146, 1, 0, '2026-12-25T03:07:53.027Z'),
('6310f3d2-5f39-467b-a2a8-d28010e1a90e', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 79.23, 3.147, 96.04, 1288, 90, 64.6, 57.248, 280, 15, 0, '2026-12-24T04:37:53.027Z'),
('2a4d9c38-e0f0-4cdd-846f-6be126e62022', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 79.86, 3.242, 89.35, 1207, 90, 63.33, 52.593, 282, 15, 0, '2026-12-24T06:07:53.027Z'),
('9c577048-bb55-499f-bb98-be1ac0f69174', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 80.43, 3.635, 86.83, 1291, 90, 60.45, 49.88, 279, 16, 0, '2026-12-24T07:37:53.027Z'),
('02c07efa-3f64-421e-9ec6-ee3011eaf8ae', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 81.26, 3.429, 91.7, 1284, 90, 60.12, 52.208, 255, 15, 0, '2026-12-24T09:07:53.027Z'),
('06536337-ab3e-4131-8744-768a2b8bd8f0', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 82.81, 4.587, 86.73, 1284, 90, 58.72, 51.604, 255, 14, 0, '2026-12-24T10:37:53.027Z'),
('8f015c8e-71d5-45fe-bb81-76ee3066ef8c', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 82.56, 3.992, 90.13, 1103, 90, 58.02, 50.554, 263, 18, 0, '2026-12-24T12:07:53.027Z'),
('ce611f63-7388-4fb5-843c-1f6d113b8fc8', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 86.23, 3.644, 91.78, 1231, 90, 56.42, 51.471, 268, 16, 0, '2026-12-24T13:37:53.027Z'),
('0ef7625f-ec97-49bd-bcda-7d95527d235a', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 87.21, 4.417, 91.99, 1246, 90, 54.52, 53.619, 281, 18, 0, '2026-12-24T15:07:53.027Z'),
('7c3e9156-060b-4705-8a74-601563462191', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 86.25, 3.468, 88.2, 1145, 90, 52.25, 51.754, 275, 15, 0, '2026-12-24T16:37:53.027Z'),
('3ed5c215-4087-4121-9d75-707940ad4618', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 84.91, 3.732, 92.84, 1237, 90, 52.42, 54.138, 278, 19, 0, '2026-12-24T18:07:53.027Z'),
('a326cac1-5c94-495f-af74-74e88b93de73', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 90.17, 4.019, 86.51, 1099, 90, 50.06, 49.66, 242, 14, 0, '2026-12-24T19:37:53.027Z'),
('3d872dec-cb8c-4db6-9514-b7b9f8be856c', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 90.27, 3.938, 96.2, 1139, 90, 48.19, 56.574, 284, 18, 0, '2026-12-24T21:07:53.027Z'),
('7b827e31-418c-4cf9-b273-855b9bb9601c', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 87.93, 4.003, 95.59, 1299, 90, 47.21, 54.714, 300, 17, 0, '2026-12-24T22:37:53.027Z'),
('9c72af21-4c1d-4319-8318-10f3f1a3b128', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 89.74, 3.194, 91.44, 1076, 90, 45.94, 52.238, 282, 17, 0, '2026-12-25T00:07:53.027Z'),
('73d06151-2f85-4697-89a0-a0b0b7807700', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 90.94, 4.407, 96.36, 1293, 90, 44.48, 54.335, 289, 20, 0, '2026-12-25T01:37:53.027Z'),
('735ba574-8d62-4b30-a0cd-36310c2fbd34', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'sim-seed-01', 'demo_simulation', 1, 89.29, 3.742, 87.73, 1075, 90, 43.39, 50.927, 269, 16, 0, '2026-12-25T03:07:53.027Z');
INSERT INTO `machine_readings` (`id`, `organisation_id`, `machine_id`, `simulation_session_id`, `data_source`, `is_demo_data`, `temperature_c`, `vibration_mm_s`, `machine_load_pct`, `operating_speed_rpm`, `runtime_minutes`, `health_score`, `energy_kwh`, `production_output`, `defect_count`, `downtime_minutes`, `recorded_at`) VALUES
('cbf9fdcf-d1a3-45e1-8a34-2de39482b9b3', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 56.71, 1.638, 78.04, 1084, 90, 82.39, 37.708, 262, 3, 0, '2026-12-24T04:37:53.027Z'),
('033b9e38-9b14-4ac0-b042-7d247ee16dcc', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 53.21, 1.817, 78.83, 1073, 90, 82.09, 36.94, 255, 6, 0, '2026-12-24T06:07:53.027Z'),
('1a9c2c3e-2f6f-435d-90f5-e59bd6771630', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 56.82, 1.926, 67.48, 1073, 90, 82.53, 32.344, 215, 5, 0, '2026-12-24T07:37:53.027Z'),
('c048e854-e19f-4411-9ded-60ad46430fdb', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 55.6, 2.5, 77.39, 1009, 90, 81.64, 35.6, 268, 5, 0, '2026-12-24T09:07:53.027Z'),
('f51a7aa8-eee3-42f3-affc-fa5374713d2b', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 54.91, 2.435, 75.19, 1004, 90, 82.2, 36.194, 260, 4, 0, '2026-12-24T10:37:53.027Z'),
('d5c1dd01-b013-4d88-998e-15ba8c6afb97', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 58.5, 2.112, 75.42, 1090, 90, 82.53, 34.785, 246, 4, 0, '2026-12-24T12:07:53.028Z'),
('16651286-0894-4745-b95a-ef820649d11a', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 56.33, 2.112, 77.71, 1027, 90, 82.07, 37.265, 278, 6, 0, '2026-12-24T13:37:53.028Z'),
('3a345ce8-9a23-4ea8-9583-96a5b8d0bfb2', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 57.86, 1.705, 75.91, 1003, 90, 81.99, 36.932, 245, 5, 0, '2026-12-24T15:07:53.028Z'),
('1b3dc351-5da6-4652-9be4-bbe1bc4d14e7', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 58.87, 1.606, 67.93, 1051, 90, 81.89, 31.951, 214, 2, 0, '2026-12-24T16:37:53.028Z'),
('3e2e1e2b-0c13-4fcc-ac62-723b221f174f', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 54.91, 1.871, 68.88, 1112, 90, 81.5, 33.223, 217, 2, 0, '2026-12-24T18:07:53.028Z'),
('59bc35db-d129-422d-87ce-532a68109316', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 53.14, 1.825, 77.45, 1041, 90, 82.04, 36.337, 277, 4, 0, '2026-12-24T19:37:53.028Z'),
('1f1d95b1-6418-4014-a278-df53d6c48c74', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 55.3, 1.772, 69.61, 1025, 90, 82.35, 33.456, 230, 3, 0, '2026-12-24T21:07:53.028Z'),
('07cf655f-c41c-4414-84ce-b81bbe1d7029', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 56.16, 1.633, 77.33, 1036, 90, 81.73, 37.432, 254, 3, 0, '2026-12-24T22:37:53.028Z'),
('7cf71193-10d3-4a6f-945f-8eabec48a1fe', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 58.49, 1.619, 67.18, 1062, 90, 81.74, 33.58, 233, 2, 0, '2026-12-25T00:07:53.028Z'),
('be0f048c-e76d-4f95-913f-e76ec26f8edc', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 56.49, 1.903, 69.06, 1072, 90, 81.47, 33.208, 239, 4, 0, '2026-12-25T01:37:53.028Z'),
('65b7bdee-9862-40c2-af1c-41414631fcf1', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'sim-seed-01', 'demo_simulation', 1, 53.55, 2.3, 65.78, 1056, 90, 82.36, 32.544, 216, 3, 0, '2026-12-25T03:07:53.028Z'),
('aaa32b9d-b446-4589-9e98-e532361f1d21', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.02, 2.401, 64.14, 1639, 90, 94.91, 33.453, 142, 2, 0, '2026-12-24T04:37:53.028Z'),
('c75c77e3-27f3-41bd-9a67-8969e0fa9fa2', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.12, 1.659, 70.87, 1503, 90, 95.49, 38.201, 149, 3, 0, '2026-12-24T06:07:53.029Z'),
('f30a7cda-30ea-4960-9e76-960e3b59b775', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 193.94, 2.335, 68.32, 1587, 90, 95.5, 36.854, 162, 3, 0, '2026-12-24T07:37:53.029Z'),
('0aa186a7-b34e-42c0-aaed-009fcd015790', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 191.91, 1.737, 70.72, 1547, 90, 94.97, 37.688, 151, 3, 0, '2026-12-24T09:07:53.029Z'),
('4e1de58f-4c5f-4934-b06f-cd895fd00c5c', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 194.58, 1.709, 71.36, 1604, 90, 95.66, 38.084, 150, 3, 0, '2026-12-24T10:37:53.029Z'),
('15f5cca0-91dc-446a-bfd7-f09e24ce823f', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 189.51, 2.326, 73.29, 1650, 90, 95.65, 38.209, 156, 4, 0, '2026-12-24T12:07:53.029Z'),
('e30555c8-af67-413d-a7d4-5a79c1042468', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 193.78, 2.274, 72.45, 1516, 90, 94.85, 37.319, 170, 3, 0, '2026-12-24T13:37:53.029Z'),
('e50d6d04-f9d5-4a62-9506-bf206ddbaccd', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.51, 1.645, 64.72, 1605, 90, 94.89, 34.769, 139, 2, 0, '2026-12-24T15:07:53.029Z'),
('02d6be29-e9b5-422a-8433-9a77cbc4b2fc', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 192.69, 2.504, 75.41, 1590, 90, 94.67, 38.636, 175, 2, 0, '2026-12-24T16:37:53.029Z'),
('ea91f395-cd81-4559-b3c4-6f00be779f50', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 191.61, 1.754, 75.47, 1641, 90, 95.08, 40.67, 157, 1, 0, '2026-12-24T18:07:53.029Z'),
('d140c286-02d7-4d9c-be2b-62c0c5d88bdc', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.33, 2.122, 76.98, 1653, 90, 95.21, 39.297, 165, 3, 0, '2026-12-24T19:37:53.029Z'),
('ee47c9b7-9a83-4f79-8ff8-2c9c2896350a', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.04, 1.664, 68.41, 1521, 90, 95.79, 37.71, 163, 4, 0, '2026-12-24T21:07:53.029Z'),
('73f6889d-a776-44ed-9c67-aa0a74ba8fdc', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.93, 1.776, 72.94, 1494, 90, 95.77, 39.553, 172, 3, 0, '2026-12-24T22:37:53.029Z'),
('e852a97f-0f21-4c0a-9c05-7ae3f7f5c9f0', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 193.32, 2.513, 71.35, 1497, 90, 94.67, 36.291, 172, 4, 0, '2026-12-25T00:07:53.029Z'),
('db3dbc6c-926d-466e-ad13-cdd30da40701', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 190.92, 2.308, 73.05, 1542, 90, 95.19, 39.268, 153, 2, 0, '2026-12-25T01:37:53.029Z'),
('17744f0e-01f0-44ab-8205-4947a4c08bac', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'sim-seed-01', 'demo_simulation', 1, 189.06, 2.09, 64.81, 1671, 90, 95.59, 35.781, 141, 2, 0, '2026-12-25T03:07:53.029Z'),
('ca79cbc9-8038-4107-baf6-4d0f38fa6a69', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 44.17, 1.368, 32.65, 646, 71.8, 88.34, 6.528, 131, 1, 18.2, '2026-12-24T04:37:53.029Z'),
('e08262f8-6c39-4647-bc5c-f62429408bb3', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 43.8, 1.27, 33.17, 650, 68.8, 89.15, 6.645, 133, 1, 21.2, '2026-12-24T06:07:53.029Z'),
('5c0801ce-e532-4d9e-9cc5-0c5b3809ff6a', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 47.12, 1.138, 31.48, 632, 71.9, 88.29, 6.444, 138, 1, 18.1, '2026-12-24T07:37:53.029Z'),
('af9406b3-ce3e-406a-8a3a-71cb98b5fac9', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.68, 0.995, 26.77, 593, 71.4, 89.03, 5.827, 118, 1, 18.6, '2026-12-24T09:07:53.029Z'),
('ccc02bbc-47d9-45e8-98a2-598de757c826', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.07, 1.141, 40.68, 430, 67.3, 88.33, 7.342, 172, 3, 22.7, '2026-12-24T10:37:53.029Z'),
('94429f0e-fc7e-41ce-80f0-8676b8bd4186', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 47.3, 0.85, 36, 444, 70.7, 88.51, 6.976, 157, 1, 19.3, '2026-12-24T12:07:53.029Z'),
('a8c08a98-0dc3-4253-a701-78a3533a4ff5', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 43.91, 1.353, 31.29, 414, 62.2, 88.45, 6.238, 113, 1, 27.8, '2026-12-24T13:37:53.029Z'),
('c3c057ac-cc0a-4a73-91ac-db22f44e542e', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.76, 1.377, 31.22, 424, 69.2, 88.62, 6.49, 137, 1, 20.8, '2026-12-24T15:07:53.029Z');
INSERT INTO `machine_readings` (`id`, `organisation_id`, `machine_id`, `simulation_session_id`, `data_source`, `is_demo_data`, `temperature_c`, `vibration_mm_s`, `machine_load_pct`, `operating_speed_rpm`, `runtime_minutes`, `health_score`, `energy_kwh`, `production_output`, `defect_count`, `downtime_minutes`, `recorded_at`) VALUES
('2ed3e0a0-91a9-4ca7-a2f0-0a7e870fddd7', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 45.88, 1.387, 26.82, 439, 72.1, 88.87, 5.941, 118, 2, 17.9, '2026-12-24T16:37:53.029Z'),
('28a659c2-b9da-408b-9808-be9d08cf0368', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 48.18, 1.21, 30.76, 557, 56.6, 88.74, 6.252, 101, 1, 33.4, '2026-12-24T18:07:53.029Z'),
('b7c8e35f-e0c3-4aa3-8d7d-2d71b0b5af9f', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.17, 1.293, 42.24, 490, 72.6, 88.39, 7.921, 173, 2, 17.4, '2026-12-24T19:37:53.029Z'),
('3176e20f-abf7-446c-a5f9-885df04f8ec5', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.3, 1.512, 30.52, 544, 65.8, 88.56, 6.402, 118, 1, 24.2, '2026-12-24T21:07:53.029Z'),
('c6b5881c-fe06-4aac-807f-40a4956e538b', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 46.12, 1.369, 29.62, 427, 58.6, 88.45, 5.941, 107, 0, 31.4, '2026-12-24T22:37:53.029Z'),
('0d800033-33d5-4ce4-8c95-c9a78a7f9367', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 45.83, 1.131, 33.26, 483, 71.1, 88.51, 6.515, 133, 1, 18.9, '2026-12-25T00:07:53.029Z'),
('6f9508e9-65f4-4cfa-96e3-218440111bdd', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 44.25, 0.91, 28.33, 413, 65.6, 89.03, 5.845, 115, 1, 24.4, '2026-12-25T01:37:53.029Z'),
('b0be79c6-1812-44bb-95bf-3216cb0acb95', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'sim-seed-01', 'demo_simulation', 1, 43.95, 1.045, 34.87, 633, 60.2, 88.34, 6.534, 124, 1, 29.8, '2026-12-25T03:07:53.029Z'),
('08c827a8-075e-4c70-ad35-fc5a90f95aa0', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 54.68, 1.986, 69.2, 802, 90, 97.7, 7.062, 254, 3, 0, '2026-12-24T04:37:53.029Z'),
('d6c46b80-5064-4c6b-bfe7-62816054873a', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 57.93, 2.169, 72.05, 815, 90, 97.11, 7.373, 290, 5, 0, '2026-12-24T06:07:53.029Z'),
('b9cad5ca-9cae-44a6-a604-a2a98d9b221d', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 56.84, 2.575, 72.73, 800, 90, 96.97, 7.661, 269, 6, 0, '2026-12-24T07:37:53.029Z'),
('39270efa-3e20-4898-962f-de8b14e1302b', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 56.49, 1.899, 74.39, 828, 90, 96.58, 7.369, 300, 3, 0, '2026-12-24T09:07:53.029Z'),
('871d77c2-03f4-47fb-8af5-f1cb05879bef', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 55.7, 2.295, 73.14, 758, 90, 97.69, 7.443, 269, 6, 0, '2026-12-24T10:37:53.029Z'),
('dfa629ac-e6f9-474d-b531-a14620c80973', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 57.66, 2.536, 71.21, 762, 90, 97.24, 7.118, 259, 5, 0, '2026-12-24T12:07:53.029Z'),
('5ef1f3d6-80ef-444f-a5d8-100b57850f60', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 54.65, 1.822, 79.63, 826, 90, 97.25, 8.045, 317, 6, 0, '2026-12-24T13:37:53.029Z'),
('5a2e3864-5dd4-4235-9c1e-555885df6dde', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 53.68, 2.431, 77.16, 832, 90, 97.54, 7.748, 288, 3, 0, '2026-12-24T15:07:53.029Z'),
('f865a488-9172-499d-9ad6-bc6781dedc45', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 53.65, 2.241, 77.38, 788, 90, 96.44, 7.562, 282, 6, 0, '2026-12-24T16:37:53.029Z'),
('e819cb20-2175-4eba-9119-c25351c91fd3', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 53.63, 2.252, 70.16, 777, 90, 96.82, 7.25, 255, 5, 0, '2026-12-24T18:07:53.029Z'),
('5990a70e-8529-475b-bfb0-fd27e8c02c06', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 56.88, 2.265, 73.38, 772, 90, 97.11, 7.267, 278, 6, 0, '2026-12-24T19:37:53.029Z'),
('1b4fb89e-d060-495b-b758-7ca0f3656ccc', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 53.84, 2.361, 65.6, 828, 90, 97.51, 6.748, 252, 5, 0, '2026-12-24T21:07:53.030Z'),
('1a1fcfee-93bc-4e80-b307-4e470ef3cee5', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 56.39, 1.824, 72.48, 787, 90, 97.62, 7.602, 295, 4, 0, '2026-12-24T22:37:53.030Z'),
('257ee264-dd6d-4640-a8b1-77ed762a0e75', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 54.63, 1.988, 67.07, 790, 90, 97.52, 7.001, 247, 5, 0, '2026-12-25T00:07:53.030Z'),
('45acbe75-92bd-4ced-a847-af1ec0053130', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 55.72, 2.125, 71.79, 763, 90, 97.58, 7.273, 275, 3, 0, '2026-12-25T01:37:53.030Z'),
('b5dd6cec-7211-48a2-a817-eaa857e885d1', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'sim-seed-01', 'demo_simulation', 1, 56.08, 2.427, 64.37, 791, 90, 96.62, 7.014, 252, 5, 0, '2026-12-25T03:07:53.030Z'),
('a49e3647-18f4-41f5-824b-2e626b38bdfe', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 57.97, 2.599, 75.29, 3394, 90, 92.62, 19.992, 128, 1, 0, '2026-12-24T19:37:53.030Z'),
('cb005060-39be-422b-b59c-f3dc99d71f9c', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 54.11, 2.026, 64.27, 3541, 90, 92.53, 17.697, 112, 2, 0, '2026-12-24T21:07:53.030Z'),
('9836282c-0f15-4226-a91e-405e96089c5e', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 53.85, 2.416, 71.94, 3589, 90, 92.94, 19.719, 124, 1, 0, '2026-12-24T22:37:53.030Z'),
('a0777617-9403-4f36-b9d0-982cbc50359e', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 56.64, 1.788, 64.37, 3687, 90, 93.43, 17.896, 114, 2, 0, '2026-12-25T00:07:53.030Z'),
('27b1031a-3eff-4e1a-b147-0dd22f24a525', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 54.74, 1.797, 74.63, 3603, 90, 92.99, 18.878, 127, 1, 0, '2026-12-25T01:37:53.030Z'),
('564d5985-cbeb-4779-ac54-b2a464a0b1fc', '20000000-0000-0000-0000-000000000002', 'm-bp-01', NULL, 'demo_simulation', 1, 57.92, 2.291, 74.14, 3670, 90, 92.96, 19.05, 127, 2, 0, '2026-12-25T03:07:53.030Z');

-- Seed: production_orders (7 rows)
DELETE FROM `production_orders`;
INSERT INTO `production_orders` (`id`, `organisation_id`, `order_number`, `product_name`, `product_sku`, `department_id`, `production_line_id`, `machine_id`, `shift_name`, `target_quantity`, `actual_quantity`, `rejected_quantity`, `priority`, `status`, `planned_start`, `planned_end`, `is_demo_data`, `notes`, `created_at`, `updated_at`) VALUES
('po-1', '20000000-0000-0000-0000-000000000001', 'PO-2026-1041', 'EV Motor Housing Mk-IV', 'EVH-401-AL', 'dept-cnc', 'line-a', 'm-vmc-01', 'Shift A (06:00-14:00)', 420, 386, 5, 'high', 'in_progress', '2026-12-24T22:37:53.032Z', '2026-12-25T08:37:53.032Z', 1, 'Priority OEM dispatch batch', '2026-12-24T08:37:53.032Z', '2026-12-25T03:37:53.032Z'),
('po-2', '20000000-0000-0000-0000-000000000001', 'PO-2026-1042', 'Differential Carrier Flange', 'DCF-209-ST', 'dept-cnc', 'line-a', 'm-vmc-02', 'Shift A (06:00-14:00)', 300, 214, 14, 'urgent', 'in_progress', '2026-12-24T21:37:53.032Z', '2026-12-25T07:37:53.032Z', 1, 'Monitor surface finish due to vibration warning', '2026-12-24T06:37:53.032Z', '2026-12-25T03:37:53.032Z'),
('po-3', '20000000-0000-0000-0000-000000000001', 'PO-2026-1043', 'Precision Drive Shaft 45mm', 'PDS-045-EN', 'dept-cnc', 'line-b', 'm-lat-01', 'Shift B (14:00-22:00)', 650, 650, 6, 'medium', 'completed', '2026-12-24T02:37:53.032Z', '2026-12-24T14:37:53.032Z', 1, NULL, '2026-12-23T12:37:53.032Z', '2026-12-24T14:37:53.032Z'),
('po-4', '20000000-0000-0000-0000-000000000001', 'PO-2026-1044', 'Chassis Mounting Bracket', 'CMB-882-CR', 'dept-fab', 'line-c', 'm-prs-01', 'Shift A (06:00-14:00)', 900, 410, 19, 'high', 'on_hold', '2026-12-24T18:37:53.032Z', '2026-12-25T10:37:53.032Z', 1, 'Paused pending hydraulic overheating inspection', '2026-12-23T22:37:53.032Z', '2026-12-25T02:37:53.032Z'),
('po-5', '20000000-0000-0000-0000-000000000001', 'PO-2026-1045', 'Sensor Enclosure PA66-GF30', 'SEN-330-PL', 'dept-mld', 'line-d', 'm-im-01', 'Shift B (14:00-22:00)', 1200, 1090, 8, 'medium', 'in_progress', '2026-12-24T20:37:53.032Z', '2026-12-25T06:37:53.032Z', 1, NULL, '2026-12-24T04:37:53.032Z', '2026-12-25T03:37:53.032Z'),
('po-6', '20000000-0000-0000-0000-000000000001', 'PO-2026-1046', 'Export Valve Kit Pack', 'EVK-110-BX', 'dept-pkg', 'line-e', 'm-pkg-01', 'Shift C (22:00-06:00)', 1500, 0, 0, 'low', 'scheduled', '2026-12-25T08:37:53.032Z', '2026-12-25T16:37:53.032Z', 1, NULL, '2026-12-24T16:37:53.032Z', '2026-12-24T16:37:53.032Z'),
('po-bp-1', '20000000-0000-0000-0000-000000000002', 'BP-2026-9001', 'Axle Pinion Spacer', 'APS-100-BP', 'dept-bp-turn', 'line-bp-1', 'm-bp-01', 'Shift A (06:00-14:00)', 500, 320, 4, 'medium', 'in_progress', '2026-12-24T23:37:53.032Z', '2026-12-25T07:37:53.032Z', 1, NULL, '2026-12-24T13:37:53.032Z', '2026-12-25T03:37:53.032Z');

-- Seed: production_logs (3 rows)
DELETE FROM `production_logs`;
INSERT INTO `production_logs` (`id`, `organisation_id`, `production_order_id`, `machine_id`, `operator_name`, `shift_name`, `units_produced`, `units_rejected`, `runtime_minutes`, `downtime_minutes`, `downtime_reason`, `is_demo_data`, `logged_at`) VALUES
('pl-1', '20000000-0000-0000-0000-000000000001', 'po-1', 'm-vmc-01', 'Ramesh Yadav', 'Shift A (06:00-14:00)', 210, 3, 225, 15, 'Tool insert indexing', 1, '2026-12-25T01:37:53.032Z'),
('pl-2', '20000000-0000-0000-0000-000000000001', 'po-2', 'm-vmc-02', 'Ramesh Yadav', 'Shift A (06:00-14:00)', 118, 9, 190, 45, 'Spindle vibration check', 1, '2026-12-25T02:37:53.032Z'),
('pl-3', '20000000-0000-0000-0000-000000000001', 'po-5', 'm-im-01', 'Mahesh Pawar', 'Shift B (14:00-22:00)', 540, 4, 230, 10, 'Hopper refill', 1, '2026-12-25T02:37:53.032Z');

-- Seed: maintenance_work_orders (6 rows)
DELETE FROM `maintenance_work_orders`;
INSERT INTO `maintenance_work_orders` (`id`, `organisation_id`, `work_order_number`, `machine_id`, `title`, `description`, `maintenance_type`, `priority`, `status`, `assigned_technician_name`, `scheduled_date`, `completed_date`, `estimated_hours`, `actual_hours`, `estimated_cost_inr`, `actual_cost_inr`, `root_cause`, `resolution_notes`, `is_demo_data`, `created_at`, `updated_at`) VALUES
('wo-1', '20000000-0000-0000-0000-000000000001', 'WO-2026-301', 'm-prs-01', 'Hydraulic Oil Cooler Overhaul', 'Heat exchanger fouling detected; operating temperature exceeded 82°C threshold.', 'corrective', 'critical', 'in_progress', 'Vikram Nair', '2026-12-25', NULL, 6, 3.5, 28500, 16200, 'Clogged oil cooler fins & degraded hydraulic seal', NULL, 1, '2026-12-24T16:37:53.032Z', '2026-12-25T03:37:53.032Z'),
('wo-2', '20000000-0000-0000-0000-000000000001', 'WO-2026-302', 'm-vmc-02', 'Spindle Bearing Vibration Inspection', 'RMS vibration crossed 6.5 mm/s. Inspect angular contact bearings and balance tool holder.', 'predictive', 'high', 'assigned', 'Sandeep Rao', '2026-12-26', NULL, 4, NULL, 18000, 0, NULL, NULL, 1, '2026-12-24T10:37:53.032Z', '2026-12-24T23:37:53.032Z'),
('wo-3', '20000000-0000-0000-0000-000000000001', 'WO-2026-303', 'm-prs-02', 'Scheduled 500-Hour Lubrication & Calibration', 'Standard preventive maintenance checklist across servo drive and ram guides.', 'preventive', 'medium', 'in_progress', 'Ajay Shinde', '2026-12-25', NULL, 3, NULL, 9500, 4200, NULL, NULL, 1, '2026-12-23T04:37:53.032Z', '2026-12-25T02:37:53.032Z'),
('wo-4', '20000000-0000-0000-0000-000000000001', 'WO-2026-304', 'm-vmc-01', 'Coolant Concentration & Filter Replacement', 'Monthly coolant tank flush and cartridge filter swap.', 'preventive', 'low', 'completed', 'Sandeep Rao', '2026-12-21', '2026-12-21', 2, 1.8, 4800, 4650, NULL, 'Replaced 5-micron filter and restored coolant refractometer index to 7.2%.', 1, '2026-12-20T04:37:53.032Z', '2026-12-21T04:37:53.032Z'),
('wo-5', '20000000-0000-0000-0000-000000000001', 'WO-2026-305', 'm-lat-01', 'Chuck Jaw Runout Check', 'Verify concentricity below 0.015mm before next aerospace shaft order.', 'inspection', 'medium', 'overdue', 'Ajay Shinde', '2026-12-23', NULL, 1.5, NULL, 3200, 0, NULL, NULL, 1, '2026-12-21T10:37:53.032Z', '2026-12-24T04:37:53.032Z'),
('wo-6', '20000000-0000-0000-0000-000000000001', 'WO-2026-306', 'm-im-01', 'Nozzle Heater Band Thermocouple Audit', 'Preventive check of Zone 1–4 heating bands.', 'preventive', 'low', 'open', NULL, '2026-12-30', NULL, 2, NULL, 5500, 0, NULL, NULL, 1, '2026-12-23T22:37:53.032Z', '2026-12-23T22:37:53.032Z');

-- Seed: maintenance_logs (2 rows)
DELETE FROM `maintenance_logs`;
INSERT INTO `maintenance_logs` (`id`, `organisation_id`, `work_order_id`, `machine_id`, `technician_name`, `action_taken`, `parts_replaced`, `downtime_minutes`, `cost_inr`, `is_demo_data`, `logged_at`) VALUES
('ml-1', '20000000-0000-0000-0000-000000000001', 'wo-4', 'm-vmc-01', 'Sandeep Rao', 'Flushed sump, replaced cartridge filter, topped synthetic coolant.', 'Filter Cartridge 5u (FC-502)', 95, 4650, 1, '2026-12-21T04:37:53.032Z'),
('ml-2', '20000000-0000-0000-0000-000000000001', 'wo-1', 'm-prs-01', 'Vikram Nair', 'Isolated hydraulic line, drained 120L oil, began cooler descaling.', 'Viton Seal Kit (VS-250)', 210, 16200, 1, '2026-12-25T02:37:53.032Z');

-- Seed: quality_inspections (5 rows)
DELETE FROM `quality_inspections`;
INSERT INTO `quality_inspections` (`id`, `organisation_id`, `inspection_code`, `batch_number`, `product_name`, `production_order_id`, `machine_id`, `department_id`, `inspector_name`, `sample_size`, `accepted_quantity`, `rejected_quantity`, `defect_category`, `severity`, `status`, `notes`, `is_demo_data`, `inspected_at`) VALUES
('qi-1', '20000000-0000-0000-0000-000000000001', 'QI-2026-801', 'B-EVH-401-A', 'EV Motor Housing Mk-IV', 'po-1', 'm-vmc-01', 'dept-cnc', 'Ananya Verma', 100, 99, 1, 'Minor burr on edge', 'minor', 'passed', NULL, 1, '2026-12-25T02:37:53.032Z'),
('qi-2', '20000000-0000-0000-0000-000000000001', 'QI-2026-802', 'B-DCF-209-A', 'Differential Carrier Flange', 'po-2', 'm-vmc-02', 'dept-cnc', 'Ananya Verma', 80, 70, 10, 'Surface chatter / Ra out of spec', 'major', 'failed', 'Correlated with spindle vibration spike on VMC-02.', 1, '2026-12-25T01:37:53.032Z'),
('qi-3', '20000000-0000-0000-0000-000000000001', 'QI-2026-803', 'B-PDS-045-B', 'Precision Drive Shaft 45mm', 'po-3', 'm-lat-01', 'dept-cnc', 'Deepak Kulkarni', 150, 149, 1, 'Chamfer dimension', 'minor', 'passed', NULL, 1, '2026-12-24T16:37:53.032Z'),
('qi-4', '20000000-0000-0000-0000-000000000001', 'QI-2026-804', 'B-CMB-882-C', 'Chassis Mounting Bracket', 'po-4', 'm-prs-01', 'dept-fab', 'Deepak Kulkarni', 120, 112, 8, 'Bend angle drift', 'major', 'conditional', NULL, 1, '2026-12-24T23:37:53.032Z'),
('qi-5', '20000000-0000-0000-0000-000000000001', 'QI-2026-805', 'B-SEN-330-A', 'Sensor Enclosure PA66-GF30', 'po-5', 'm-im-01', 'dept-mld', 'Ananya Verma', 200, 199, 1, 'Flash line', 'none', 'passed', NULL, 1, '2026-12-25T00:37:53.032Z');

-- Seed: energy_readings (75 rows)
DELETE FROM `energy_readings`;
INSERT INTO `energy_readings` (`id`, `organisation_id`, `machine_id`, `department_id`, `energy_kwh`, `peak_demand_kw`, `power_factor`, `cost_inr`, `is_abnormal`, `data_source`, `is_demo_data`, `recorded_at`) VALUES
('en-VMC-01-0', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 27.48, 16.72, 0.91, 233.58, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.013Z'),
('en-VMC-01-2', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 26.74, 17.09, 0.94, 227.29, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.015Z'),
('en-VMC-01-4', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 28.14, 16.86, 0.97, 239.19, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.023Z'),
('en-VMC-01-6', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 25.8, 14.94, 0.92, 219.3, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.023Z'),
('en-VMC-01-8', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 26.79, 17.12, 0.95, 227.72, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.023Z'),
('en-VMC-01-10', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 25.25, 14.75, 0.91, 214.63, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.023Z'),
('en-VMC-01-12', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 27.2, 16.68, 0.94, 231.2, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.024Z'),
('en-VMC-01-14', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'dept-cnc', 27.51, 16.28, 0.97, 233.84, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.024Z'),
('en-VMC-02-0', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 34.01, 21.16, 0.91, 289.08, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.025Z'),
('en-VMC-02-2', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 33.12, 19.99, 0.94, 281.52, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.025Z'),
('en-VMC-02-4', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 33.25, 20.47, 0.97, 282.63, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.025Z'),
('en-VMC-02-6', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 30.48, 19.02, 0.92, 259.08, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.025Z'),
('en-VMC-02-8', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 31.36, 19.05, 0.95, 266.56, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.025Z'),
('en-VMC-02-10', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 33.79, 20.71, 0.91, 287.21, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.025Z'),
('en-VMC-02-12', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 33.9, 20.84, 0.94, 288.15, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.026Z'),
('en-VMC-02-14', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 31.17, 19.39, 0.97, 264.94, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.026Z'),
('en-LAT-01-0', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 22.85, 13.66, 0.91, 194.23, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.026Z'),
('en-LAT-01-2', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 23.39, 13.94, 0.94, 198.81, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.026Z'),
('en-LAT-01-4', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 23.56, 14.09, 0.97, 200.26, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.026Z'),
('en-LAT-01-6', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 22.67, 14.33, 0.92, 192.7, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.026Z'),
('en-LAT-01-8', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 21.35, 12.59, 0.95, 181.48, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.026Z'),
('en-LAT-01-10', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 21.73, 12.74, 0.91, 184.71, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.026Z'),
('en-LAT-01-12', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 23, 14.73, 0.94, 195.5, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.026Z'),
('en-LAT-01-14', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 23.11, 14.52, 0.97, 196.44, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.026Z'),
('en-LAT-02-0', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 17.37, 10.75, 0.91, 147.65, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.026Z'),
('en-LAT-02-2', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 18.32, 11.48, 0.94, 155.72, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.026Z'),
('en-LAT-02-4', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 16.23, 9.98, 0.97, 137.96, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.026Z'),
('en-LAT-02-6', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 18.24, 10.79, 0.92, 155.04, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.026Z'),
('en-LAT-02-8', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 15.89, 9.77, 0.95, 135.06, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.026Z'),
('en-LAT-02-10', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 18.17, 11.4, 0.91, 154.45, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.026Z'),
('en-LAT-02-12', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 18.89, 11.69, 0.94, 160.56, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.026Z'),
('en-LAT-02-14', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'dept-cnc', 19.21, 11.96, 0.97, 163.28, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.027Z'),
('en-PRS-01-0', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 79, 35.53, 0.91, 671.5, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.027Z'),
('en-PRS-01-2', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 68.83, 32.13, 0.94, 585.05, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.027Z'),
('en-PRS-01-4', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 71.21, 32.09, 0.97, 605.28, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.027Z'),
('en-PRS-01-6', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 71.03, 33.96, 0.92, 603.75, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.027Z'),
('en-PRS-01-8', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 71.42, 32.63, 0.95, 607.07, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.027Z'),
('en-PRS-01-10', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 68.53, 32.01, 0.78, 582.5, 1, 'demo_simulation', 1, '2026-12-24T19:37:53.027Z'),
('en-PRS-01-12', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 75.51, 35.37, 0.78, 641.84, 1, 'demo_simulation', 1, '2026-12-24T22:37:53.027Z'),
('en-PRS-01-14', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 74.98, 35.65, 0.78, 637.33, 1, 'demo_simulation', 1, '2026-12-25T01:37:53.027Z');
INSERT INTO `energy_readings` (`id`, `organisation_id`, `machine_id`, `department_id`, `energy_kwh`, `peak_demand_kw`, `power_factor`, `cost_inr`, `is_abnormal`, `data_source`, `is_demo_data`, `recorded_at`) VALUES
('en-PRS-02-0', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 37.71, 22.63, 0.91, 320.54, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.027Z'),
('en-PRS-02-2', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 32.34, 19.57, 0.94, 274.89, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.027Z'),
('en-PRS-02-4', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 36.19, 21.81, 0.97, 307.62, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.027Z'),
('en-PRS-02-6', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 37.27, 22.54, 0.92, 316.8, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.028Z'),
('en-PRS-02-8', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 31.95, 19.7, 0.95, 271.57, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.028Z'),
('en-PRS-02-10', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 36.34, 22.46, 0.91, 308.89, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.028Z'),
('en-PRS-02-12', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 37.43, 22.43, 0.94, 318.15, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.028Z'),
('en-PRS-02-14', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'dept-fab', 33.21, 20.03, 0.97, 282.29, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.028Z'),
('en-IM-01-0', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 33.45, 20.52, 0.91, 284.33, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.028Z'),
('en-IM-01-2', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 36.85, 21.86, 0.94, 313.23, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.029Z'),
('en-IM-01-4', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 38.08, 22.84, 0.97, 323.68, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.029Z'),
('en-IM-01-6', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 37.32, 23.18, 0.92, 317.22, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.029Z'),
('en-IM-01-8', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 38.64, 24.13, 0.95, 328.44, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.029Z'),
('en-IM-01-10', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 39.3, 24.63, 0.91, 334.05, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.029Z'),
('en-IM-01-12', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 39.55, 23.34, 0.94, 336.17, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.029Z'),
('en-IM-01-14', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'dept-mld', 39.27, 23.38, 0.97, 333.8, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.029Z'),
('en-PKG-01-0', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 6.53, 3.1, 0.91, 55.51, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.029Z'),
('en-PKG-01-2', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 6.44, 2.99, 0.94, 54.74, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.029Z'),
('en-PKG-01-4', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 7.34, 3.86, 0.97, 62.39, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.029Z'),
('en-PKG-01-6', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 6.24, 2.97, 0.92, 53.04, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.029Z'),
('en-PKG-01-8', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 5.94, 2.55, 0.95, 50.49, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.029Z'),
('en-PKG-01-10', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 7.92, 4.01, 0.91, 67.32, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.029Z'),
('en-PKG-01-12', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 5.94, 2.81, 0.94, 50.49, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.029Z'),
('en-PKG-01-14', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'dept-pkg', 5.84, 2.69, 0.97, 49.64, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.029Z'),
('en-ASM-01-0', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.06, 4.29, 0.91, 60.01, 0, 'demo_simulation', 1, '2026-12-24T04:37:53.029Z'),
('en-ASM-01-2', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.66, 4.51, 0.94, 65.11, 0, 'demo_simulation', 1, '2026-12-24T07:37:53.029Z'),
('en-ASM-01-4', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.44, 4.53, 0.97, 63.24, 0, 'demo_simulation', 1, '2026-12-24T10:37:53.029Z'),
('en-ASM-01-6', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 8.04, 4.94, 0.92, 68.34, 0, 'demo_simulation', 1, '2026-12-24T13:37:53.029Z'),
('en-ASM-01-8', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.56, 4.8, 0.95, 64.26, 0, 'demo_simulation', 1, '2026-12-24T16:37:53.029Z'),
('en-ASM-01-10', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.27, 4.55, 0.91, 61.79, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.029Z'),
('en-ASM-01-12', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.6, 4.49, 0.94, 64.6, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.030Z'),
('en-ASM-01-14', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'dept-pkg', 7.27, 4.45, 0.97, 61.79, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.030Z'),
('en-BP-LAT-01-0', '20000000-0000-0000-0000-000000000002', 'm-bp-01', 'dept-bp-turn', 19.99, 12.05, 0.91, 169.91, 0, 'demo_simulation', 1, '2026-12-24T19:37:53.030Z'),
('en-BP-LAT-01-2', '20000000-0000-0000-0000-000000000002', 'm-bp-01', 'dept-bp-turn', 19.72, 11.51, 0.94, 167.62, 0, 'demo_simulation', 1, '2026-12-24T22:37:53.030Z'),
('en-BP-LAT-01-4', '20000000-0000-0000-0000-000000000002', 'm-bp-01', 'dept-bp-turn', 18.88, 11.94, 0.97, 160.48, 0, 'demo_simulation', 1, '2026-12-25T01:37:53.030Z');

-- Seed: alerts (6 rows)
DELETE FROM `alerts`;
INSERT INTO `alerts` (`id`, `organisation_id`, `machine_id`, `department_id`, `title`, `message`, `severity`, `category`, `metric_name`, `metric_value`, `threshold_value`, `status`, `assigned_to_name`, `acknowledged_by`, `acknowledged_at`, `resolved_at`, `resolution_notes`, `is_demo_data`, `triggered_at`) VALUES
('al-1', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 'PRS-01 Hydraulic Overheating Critical', 'Hydraulic oil temperature reached 86.4°C (threshold: 78°C). Press held for maintenance.', 'critical', 'temperature', 'temperature_c', 86.4, 78, 'active', 'Vikram Nair', NULL, NULL, NULL, NULL, 1, '2026-12-25T03:07:53.032Z'),
('al-2', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 'VMC-02 Excessive Spindle Vibration', 'RMS vibration sustained at 7.1 mm/s (threshold: 6.8 mm/s). Elevated scrap detected on PO-2026-1042.', 'high', 'vibration', 'vibration_mm_s', 7.1, 6.8, 'active', 'Sandeep Rao', NULL, NULL, NULL, NULL, 1, '2026-12-25T02:25:53.032Z'),
('al-3', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'dept-fab', 'Abnormal Energy Draw Detected', 'PRS-01 power consumption 38% above baseline with power factor drop to 0.78.', 'high', 'energy', 'power_factor', 0.78, 0.88, 'acknowledged', 'Priya Deshmukh', 'user-acme-ops', '2026-12-25T03:37:53.033Z', NULL, NULL, 1, '2026-12-25T01:37:53.033Z'),
('al-4', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'dept-cnc', 'Batch Quality Rejection Above Target', 'Inspection QI-2026-802 recorded 12.5% rejection rate on Differential Carrier Flange.', 'medium', 'quality', 'rejection_rate_pct', 12.5, 2, 'active', 'Sneha Joshi', NULL, NULL, NULL, NULL, 1, '2026-12-25T01:37:53.033Z'),
('al-5', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'dept-cnc', 'Overdue Maintenance Work Order WO-2026-305', 'Chuck jaw runout inspection passed scheduled completion date by 2 days.', 'medium', 'maintenance', NULL, NULL, NULL, 'active', 'Ajay Shinde', NULL, NULL, NULL, NULL, 1, '2026-12-24T12:37:53.033Z'),
('al-6', '20000000-0000-0000-0000-000000000001', NULL, 'dept-pkg', 'Simulation Baseline Completed', 'Synthetic demonstration run (Seed 202601) populated 144 timestamped telemetry readings.', 'informational', 'system', NULL, NULL, NULL, 'resolved', NULL, NULL, NULL, '2026-12-25T03:37:53.033Z', NULL, 1, '2026-12-25T03:37:53.033Z');

-- Seed: notifications (4 rows)
DELETE FROM `notifications`;
INSERT INTO `notifications` (`id`, `organisation_id`, `user_id`, `alert_id`, `title`, `message`, `type`, `link_url`, `is_read`, `created_at`) VALUES
('nt-1', '20000000-0000-0000-0000-000000000001', NULL, 'al-1', 'Critical: PRS-01 Overheating', 'Hydraulic oil temperature reached 86.4°C. Immediate action required.', 'danger', '/dashboard/alerts', 0, '2026-12-25T03:07:53.033Z'),
('nt-2', '20000000-0000-0000-0000-000000000001', NULL, 'al-2', 'High: VMC-02 Vibration Spike', 'Spindle RMS vibration crossed 6.8 mm/s threshold.', 'warning', '/dashboard/machines/m-vmc-02', 0, '2026-12-25T02:25:53.033Z'),
('nt-3', '20000000-0000-0000-0000-000000000001', NULL, 'al-4', 'Quality Hold Suggested', 'Batch B-DCF-209-A failed sample inspection (10/80 rejected).', 'warning', '/dashboard/quality', 0, '2026-12-25T01:37:53.033Z'),
('nt-4', '20000000-0000-0000-0000-000000000001', NULL, NULL, 'Demo Environment Active', 'Displaying clearly labelled synthetic telemetry for Acme Manufacturing Pvt. Ltd.', 'info', '/dashboard/simulation', 1, '2026-12-24T04:37:53.033Z');

-- Seed: predictions (9 rows)
DELETE FROM `predictions`;
INSERT INTO `predictions` (`id`, `organisation_id`, `machine_id`, `model_type`, `health_score`, `failure_risk_pct`, `estimated_rul_hours`, `estimated_downtime_hours`, `priority`, `anomalies`, `recommendation`, `explanation`, `is_simulated_data_warning`, `predicted_at`) VALUES
('2b0adf03-4758-472e-a5ce-efd7c304241a', '20000000-0000-0000-0000-000000000001', 'm-vmc-01', 'rule_based_v1', 95.2, 5.7, 801.6, 0.8, 'low', '[]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'All monitored parameters across the last 12 readings stayed within nominal operating bands (Temp 56.2°C, Vib 2.09 mm/s).', 1, '2026-12-25T04:37:53.031Z'),
('b3c13006-cea3-4cc6-9393-43fd4cc291c5', '20000000-0000-0000-0000-000000000001', 'm-vmc-02', 'rule_based_v1', 25.2, 88, 102, 8.5, 'critical', '["Avg vibration 9.51 mm/s ≥ critical 6.8 mm/s","Elevated scrap/defect rate (7.8%)"]', 'Schedule immediate inspection and halt non-urgent production orders. Check spindle/bearing assemblies and coolant systems.', 'Rule-based engine flagged 2 indicator(s) across the last 12 readings: Avg vibration 9.51 mm/s ≥ critical 6.8 mm/s; Elevated scrap/defect rate (7.8%).', 1, '2026-12-25T04:37:53.031Z'),
('eced73ab-abf2-4c34-8f61-b5206ff2d199', '20000000-0000-0000-0000-000000000001', 'm-lat-01', 'rule_based_v1', 92.7, 8.6, 776.9, 0.8, 'low', '[]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'All monitored parameters across the last 12 readings stayed within nominal operating bands (Temp 55.2°C, Vib 2.05 mm/s).', 1, '2026-12-25T04:37:53.031Z'),
('52c89c37-f4e3-4830-aab0-2b952217c1c3', '20000000-0000-0000-0000-000000000001', 'm-lat-02', 'rule_based_v1', 96.6, 4, 816, 0.8, 'low', '[]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'All monitored parameters across the last 12 readings stayed within nominal operating bands (Temp 55.9°C, Vib 2.20 mm/s).', 1, '2026-12-25T04:37:53.031Z'),
('5140ad36-a30f-4d4e-82c7-15ef66b6b637', '20000000-0000-0000-0000-000000000001', 'm-prs-01', 'rule_based_v1', 30.3, 82, 153, 8.5, 'critical', '["Avg temperature 87.4°C ≥ critical 78°C","Elevated scrap/defect rate (6.1%)"]', 'Schedule immediate inspection and halt non-urgent production orders. Check spindle/bearing assemblies and coolant systems.', 'Rule-based engine flagged 2 indicator(s) across the last 12 readings: Avg temperature 87.4°C ≥ critical 78°C; Elevated scrap/defect rate (6.1%).', 1, '2026-12-25T04:37:53.032Z'),
('e1f5429f-18db-4239-bff7-cddb0a978be7', '20000000-0000-0000-0000-000000000001', 'm-prs-02', 'rule_based_v1', 84.7, 18, 697, 0.8, 'low', '[]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'All monitored parameters across the last 12 readings stayed within nominal operating bands (Temp 56.2°C, Vib 1.91 mm/s).', 1, '2026-12-25T04:37:53.032Z'),
('2bcf0164-e232-46ae-83d7-9625002487f8', '20000000-0000-0000-0000-000000000001', 'm-im-01', 'rule_based_v1', 96, 4.7, 810.1, 0.8, 'low', '[]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'All monitored parameters across the last 12 readings stayed within nominal operating bands (Temp 191.4°C, Vib 2.06 mm/s).', 1, '2026-12-25T04:37:53.032Z'),
('618600fa-f82d-4b1a-ad89-47b2e81d9472', '20000000-0000-0000-0000-000000000001', 'm-pkg-01', 'rule_based_v1', 76.7, 27.4, 617.1, 0.8, 'low', '["288 min recent unplanned downtime"]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'Rule-based engine flagged 1 indicator(s) across the last 12 readings: 288 min recent unplanned downtime.', 1, '2026-12-25T04:37:53.032Z'),
('a6e3dce4-0340-4acc-a143-460a1cab4e7a', '20000000-0000-0000-0000-000000000001', 'm-asm-01', 'rule_based_v1', 87.4, 14.8, 724.2, 0.8, 'low', '["Avg temperature 55.2°C above warning 50°C"]', 'Continue standard preventive maintenance schedule and weekly inspection.', 'Rule-based engine flagged 1 indicator(s) across the last 12 readings: Avg temperature 55.2°C above warning 50°C.', 1, '2026-12-25T04:37:53.032Z');

-- Seed: reports (2 rows)
DELETE FROM `reports`;
INSERT INTO `reports` (`id`, `organisation_id`, `created_by`, `name`, `category`, `format`, `date_from`, `date_to`, `row_count`, `file_size_bytes`, `is_demo_data`, `created_at`) VALUES
('rep-1', '20000000-0000-0000-0000-000000000001', 'user-acme-ops', 'Weekly OEE Performance Summary (Demo)', 'oee', 'pdf', '2026-12-18', '2026-12-25', 9, 48200, 1, '2026-12-24T10:37:53.033Z'),
('rep-2', '20000000-0000-0000-0000-000000000001', 'user-acme-prod', 'Shift Production Order Log (Demo)', 'production', 'xlsx', '2026-12-18', '2026-12-25', 6, 21450, 1, '2026-12-23T16:37:53.033Z');

-- Seed: subscriptions (2 rows)
DELETE FROM `subscriptions`;
INSERT INTO `subscriptions` (`id`, `organisation_id`, `plan_id`, `plan_code`, `status`, `billing_cycle`, `mode`, `current_period_start`, `current_period_end`, `updated_at`) VALUES
('sub-acme', '20000000-0000-0000-0000-000000000001', 'plan-enterprise', 'enterprise', 'active', 'annual', 'demo_test', '2026-11-25T04:37:53.033Z', '2027-11-25T04:37:53.033Z', '2026-12-25T04:37:52.932Z'),
('sub-bharat', '20000000-0000-0000-0000-000000000002', 'plan-starter', 'starter', 'active', 'monthly', 'demo_test', '2026-12-15T04:37:53.033Z', '2027-01-14T04:37:53.033Z', '2026-12-25T04:37:52.932Z');

-- Seed: audit_logs (3 rows)
DELETE FROM `audit_logs`;
INSERT INTO `audit_logs` (`id`, `organisation_id`, `user_id`, `user_email`, `action`, `entity_type`, `entity_id`, `details`, `created_at`) VALUES
('aud-1', '20000000-0000-0000-0000-000000000001', 'user-acme-ops', 'ops@acmemfg.demo', 'simulation.seed_completed', 'simulation_session', 'sim-seed-01', '{"readings_generated":144,"random_seed":202601}', '2026-12-25T03:37:53.033Z'),
('aud-2', '20000000-0000-0000-0000-000000000001', 'user-acme-maint', 'maintenance@acmemfg.demo', 'work_order.created', 'maintenance_work_order', 'wo-1', '{"machine_code":"PRS-01","priority":"critical"}', '2026-12-24T16:37:53.033Z'),
('aud-3', '20000000-0000-0000-0000-000000000001', 'user-acme-owner', 'owner@acmemfg.demo', 'subscription.mode_verified', 'subscription', 'sub-acme', '{"plan":"enterprise","mode":"demo_test"}', '2026-12-24T04:37:53.033Z');

-- Seed: integration_sources (5 rows)
DELETE FROM `integration_sources`;
INSERT INTO `integration_sources` (`id`, `organisation_id`, `name`, `protocol`, `endpoint_url`, `status`, `last_sync_at`, `notes`, `created_at`) VALUES
('int-sim', '20000000-0000-0000-0000-000000000001', 'MachineIQ Synthetic Telemetry Engine', 'demo_simulator', NULL, 'active_demo', '2026-12-25T03:37:53.033Z', 'Active demonstration source generating seeded, timestamped industrial readings.', '2026-11-26T00:37:53.033Z'),
('int-mqtt', '20000000-0000-0000-0000-000000000001', 'Plant Floor MQTT Broker', 'mqtt', 'mqtts://broker.example.internal:8883', 'pending_configuration', NULL, 'Planned integration — not yet connected to live shop-floor gateways.', '2026-11-30T04:37:53.033Z'),
('int-opcua', '20000000-0000-0000-0000-000000000001', 'Siemens / Fanuc OPC UA Server', 'opc_ua', 'opc.tcp://gateway.example.internal:4840', 'pending_configuration', NULL, 'Adapter schema ready; pending on-premise OPC UA gateway validation.', '2026-11-30T04:37:53.033Z'),
('int-modbus', '20000000-0000-0000-0000-000000000001', 'Energy Meter Modbus TCP Gateway', 'modbus_tcp', 'modbus://10.20.4.12:502', 'pending_configuration', NULL, 'Planned sub-metering integration for kWh and power factor ingestion.', '2026-12-04T08:37:53.033Z'),
('int-csv', '20000000-0000-0000-0000-000000000001', 'Batch CSV / Excel Data Importer', 'csv_import', NULL, 'pending_configuration', NULL, 'Planned offline import pipeline for legacy shift logs.', '2026-12-04T08:37:53.033Z');

SET FOREIGN_KEY_CHECKS = 1;
-- End of MachineIQ XAMPP/phpMyAdmin SQL Import Script