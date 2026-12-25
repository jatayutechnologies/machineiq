export type RoleCode =
  | "platform_super_admin"
  | "organisation_owner"
  | "organisation_admin"
  | "operations_manager"
  | "production_manager"
  | "maintenance_manager"
  | "operator"
  | "viewer";

export type MachineStatus =
  | "operational"
  | "idle"
  | "warning"
  | "critical"
  | "maintenance"
  | "offline";

export type SimulationScenario =
  | "normal_operation"
  | "high_production_load"
  | "low_production_demand"
  | "machine_overheating"
  | "excessive_vibration"
  | "machine_breakdown"
  | "recovery_after_maintenance";

export type ProductionOrderStatus =
  | "planned"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "on_hold"
  | "cancelled";

export type WorkOrderStatus =
  | "open"
  | "assigned"
  | "in_progress"
  | "completed"
  | "overdue";

export type AlertSeverity = "critical" | "high" | "medium" | "informational";
export type AlertStatus = "active" | "acknowledged" | "resolved";
export type PlanCode = "starter" | "professional" | "enterprise";

export interface SubscriptionPlan {
  id: string;
  code: PlanCode;
  name: string;
  tagline: string;
  monthly_price_inr: number;
  annual_price_inr: number;
  max_machines: number;
  max_users: number;
  max_monthly_reports: number;
  features: string[];
  entitlements: Record<string, boolean>;
}

export interface Role {
  id: string;
  code: RoleCode;
  name: string;
  description: string;
  hierarchy_level: number;
  permissions: string[];
}

export interface OrganisationSettings {
  oee_target: number;
  energy_cost_per_kwh: number;
  shift_hours: number;
  downtime_cost_per_hour: number;
  availability_target: number;
  performance_target: number;
  quality_target: number;
  temp_warning_c: number;
  temp_critical_c: number;
  vibration_warning_mm_s: number;
  vibration_critical_mm_s: number;
}

export interface Organisation {
  id: string;
  slug: string;
  name: string;
  industry: string;
  registration_number?: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  timezone: string;
  currency: string;
  contact_email?: string;
  contact_phone?: string;
  is_demo: boolean;
  settings: OrganisationSettings;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  job_title?: string;
  phone?: string;
  password_hash: string; // server-only; never serialized to client
  default_organisation_id: string;
  is_platform_admin: boolean;
  theme_preference: "light" | "dark" | "system";
  created_at: string;
  updated_at: string;
}

export interface PublicProfile {
  id: string;
  email: string;
  full_name: string;
  job_title?: string;
  phone?: string;
  default_organisation_id: string;
  is_platform_admin: boolean;
  theme_preference: "light" | "dark" | "system";
  created_at: string;
}

export interface OrganisationMember {
  id: string;
  organisation_id: string;
  user_id?: string;
  invited_email?: string;
  role_id: string;
  role_code: RoleCode;
  department_id?: string;
  status: "active" | "invited" | "suspended";
  joined_at: string;
  created_at: string;
}

export interface Department {
  id: string;
  organisation_id: string;
  code: string;
  name: string;
  description?: string;
  target_oee: number;
  energy_budget_kwh: number;
  created_at: string;
}

export interface ProductionLine {
  id: string;
  organisation_id: string;
  department_id: string;
  code: string;
  name: string;
  shift_pattern: string;
  rated_capacity_per_hour: number;
  status: "active" | "idle" | "maintenance";
  created_at: string;
}

export interface MachineCategory {
  id: string;
  organisation_id?: string | null;
  code: string;
  name: string;
  description?: string;
  default_temp_warning: number;
  default_temp_critical: number;
  default_vibration_warning: number;
  default_vibration_critical: number;
}

export interface Machine {
  id: string;
  organisation_id: string;
  department_id: string;
  production_line_id: string;
  category_id: string;
  machine_code: string;
  name: string;
  manufacturer: string;
  model_number: string;
  serial_number: string;
  purchase_date?: string;
  installation_date?: string;
  status: MachineStatus;
  health_score: number;
  ideal_cycle_time_sec: number;
  rated_power_kw: number;
  specifications: Record<string, string | number | boolean>;
  is_demo_data: boolean;
  last_maintenance_date?: string;
  next_maintenance_date?: string;
  created_at: string;
  updated_at: string;
}

export interface SimulationSession {
  id: string;
  organisation_id: string;
  created_by?: string;
  name: string;
  scenario: SimulationScenario;
  random_seed: number;
  interval_seconds: number;
  machine_ids: string[];
  status: "running" | "paused" | "stopped" | "completed";
  ticks_generated: number;
  started_at?: string;
  stopped_at?: string;
  notes?: string;
  created_at: string;
}

export interface MachineReading {
  id: string;
  organisation_id: string;
  machine_id: string;
  simulation_session_id?: string | null;
  data_source:
    | "demo_simulation"
    | "manual_entry"
    | "mqtt"
    | "opc_ua"
    | "modbus"
    | "rest_api"
    | "csv_import";
  is_demo_data: boolean;
  temperature_c: number;
  vibration_mm_s: number;
  machine_load_pct: number;
  operating_speed_rpm: number;
  runtime_minutes: number;
  health_score: number;
  energy_kwh: number;
  production_output: number;
  defect_count: number;
  downtime_minutes: number;
  recorded_at: string;
}

export interface ProductionOrder {
  id: string;
  organisation_id: string;
  order_number: string;
  product_name: string;
  product_sku: string;
  department_id: string;
  production_line_id: string;
  machine_id?: string | null;
  shift_name:
    | "Shift A (06:00-14:00)"
    | "Shift B (14:00-22:00)"
    | "Shift C (22:00-06:00)";
  target_quantity: number;
  actual_quantity: number;
  rejected_quantity: number;
  priority: "low" | "medium" | "high" | "urgent";
  status: ProductionOrderStatus;
  planned_start: string;
  planned_end: string;
  is_demo_data: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductionLog {
  id: string;
  organisation_id: string;
  production_order_id: string;
  machine_id?: string | null;
  operator_name: string;
  shift_name: string;
  units_produced: number;
  units_rejected: number;
  runtime_minutes: number;
  downtime_minutes: number;
  downtime_reason?: string;
  is_demo_data: boolean;
  logged_at: string;
}

export interface MaintenanceWorkOrder {
  id: string;
  organisation_id: string;
  work_order_number: string;
  machine_id: string;
  title: string;
  description?: string;
  maintenance_type: "preventive" | "corrective" | "predictive" | "inspection";
  priority: "low" | "medium" | "high" | "critical";
  status: WorkOrderStatus;
  assigned_technician_name?: string;
  scheduled_date: string;
  completed_date?: string;
  estimated_hours: number;
  actual_hours?: number;
  estimated_cost_inr: number;
  actual_cost_inr: number;
  root_cause?: string;
  resolution_notes?: string;
  is_demo_data: boolean;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceLog {
  id: string;
  organisation_id: string;
  work_order_id: string;
  machine_id: string;
  technician_name: string;
  action_taken: string;
  parts_replaced?: string;
  downtime_minutes: number;
  cost_inr: number;
  is_demo_data: boolean;
  logged_at: string;
}

export interface QualityInspection {
  id: string;
  organisation_id: string;
  inspection_code: string;
  batch_number: string;
  product_name: string;
  production_order_id?: string | null;
  machine_id?: string | null;
  department_id: string;
  inspector_name: string;
  sample_size: number;
  accepted_quantity: number;
  rejected_quantity: number;
  defect_category?: string;
  severity: "none" | "minor" | "major" | "critical";
  status: "passed" | "conditional" | "failed";
  notes?: string;
  is_demo_data: boolean;
  inspected_at: string;
}

export interface EnergyReading {
  id: string;
  organisation_id: string;
  machine_id?: string | null;
  department_id: string;
  energy_kwh: number;
  peak_demand_kw: number;
  power_factor: number;
  cost_inr: number;
  is_abnormal: boolean;
  data_source: string;
  is_demo_data: boolean;
  recorded_at: string;
}

export interface AlertItem {
  id: string;
  organisation_id: string;
  machine_id?: string | null;
  department_id?: string | null;
  title: string;
  message: string;
  severity: AlertSeverity;
  category:
    | "equipment"
    | "temperature"
    | "vibration"
    | "energy"
    | "quality"
    | "maintenance"
    | "production"
    | "system";
  metric_name?: string;
  metric_value?: number;
  threshold_value?: number;
  status: AlertStatus;
  assigned_to_name?: string;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_at?: string;
  resolution_notes?: string;
  is_demo_data: boolean;
  triggered_at: string;
}

export interface NotificationItem {
  id: string;
  organisation_id: string;
  user_id?: string | null;
  alert_id?: string | null;
  title: string;
  message: string;
  type: "info" | "warning" | "danger" | "success";
  link_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface Prediction {
  id: string;
  organisation_id: string;
  machine_id: string;
  model_type:
    | "rule_based_v1"
    | "sklearn_random_forest"
    | "sklearn_isolation_forest";
  health_score: number;
  failure_risk_pct: number;
  estimated_rul_hours: number;
  estimated_downtime_hours: number;
  priority: "low" | "medium" | "high" | "critical";
  anomalies: string[];
  recommendation: string;
  explanation: string;
  is_simulated_data_warning: boolean;
  predicted_at: string;
}

export interface ReportRecord {
  id: string;
  organisation_id: string;
  created_by?: string;
  name: string;
  category:
    | "production"
    | "machine_performance"
    | "maintenance"
    | "energy"
    | "quality"
    | "oee"
    | "downtime";
  format: "pdf" | "csv" | "xlsx";
  date_from?: string;
  date_to?: string;
  row_count: number;
  file_size_bytes: number;
  is_demo_data: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  organisation_id: string;
  plan_id: string;
  plan_code: PlanCode;
  status: "trialing" | "active" | "past_due" | "cancelled";
  billing_cycle: "monthly" | "annual";
  mode: "demo_test" | "razorpay_live" | "stripe_live";
  current_period_start: string;
  current_period_end: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  organisation_id?: string | null;
  user_id?: string | null;
  user_email?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface IntegrationSource {
  id: string;
  organisation_id: string;
  name: string;
  protocol:
    | "demo_simulator"
    | "mqtt"
    | "opc_ua"
    | "modbus_tcp"
    | "rest_api"
    | "csv_import"
    | "excel_import";
  endpoint_url?: string;
  status: "active_demo" | "pending_configuration" | "disconnected" | "error";
  last_sync_at?: string;
  notes?: string;
  created_at: string;
}

export interface DemoRequest {
  id: string;
  full_name: string;
  work_email: string;
  company_name: string;
  industry: string;
  machine_count_range: string;
  phone?: string;
  message?: string;
  status: "new" | "contacted" | "scheduled" | "closed";
  created_at: string;
}

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  organisationId: string;
  organisationName: string;
  roleCode: RoleCode;
  isPlatformAdmin: boolean;
  exp: number;
}

export interface OEEResult {
  availability_pct: number;
  performance_pct: number;
  quality_pct: number;
  oee_pct: number;
  planned_minutes: number;
  run_time_minutes: number;
  downtime_minutes: number;
  total_units: number;
  good_units: number;
}

export interface MachineIQStore {
  subscription_plans: SubscriptionPlan[];
  roles: Role[];
  organisations: Organisation[];
  profiles: Profile[];
  organisation_members: OrganisationMember[];
  departments: Department[];
  production_lines: ProductionLine[];
  machine_categories: MachineCategory[];
  machines: Machine[];
  simulation_sessions: SimulationSession[];
  machine_readings: MachineReading[];
  production_orders: ProductionOrder[];
  production_logs: ProductionLog[];
  maintenance_work_orders: MaintenanceWorkOrder[];
  maintenance_logs: MaintenanceLog[];
  quality_inspections: QualityInspection[];
  energy_readings: EnergyReading[];
  alerts: AlertItem[];
  notifications: NotificationItem[];
  predictions: Prediction[];
  reports: ReportRecord[];
  subscriptions: Subscription[];
  audit_logs: AuditLog[];
  integration_sources: IntegrationSource[];
  demo_requests: DemoRequest[];
}
