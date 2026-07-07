// Display-label unions used throughout the UI. Backend wire values are snake_case
// (e.g. "security_engineer", "passive_baseline_scan") and are converted to/from
// these labels by the WIRE_TO_LABEL / LABEL_TO_WIRE maps below, inside lib/api/*.ts.

export type UserRole = 'Admin' | 'Security Engineer' | 'Developer' | 'Viewer'

export type ProjectEnvironment = 'Local' | 'Staging' | 'QA' | 'Internal'
export type ProjectStatus = 'Active' | 'Archived'
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical'

export type ScanType =
  | 'Passive Baseline Scan'
  | 'Authenticated Scan'
  | 'API Scan'
  | 'Full Local/Staging Scan'

export type ScanStatus = 'Queued' | 'Running' | 'Completed' | 'Failed' | 'Cancelled'

export type FindingSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational'
export type FindingConfidence = 'High' | 'Medium' | 'Low'

export type FindingStatus = 'Open' | 'In Review' | 'Fixed' | 'Accepted Risk' | 'False Positive'

export type ToolStatus = 'Connected' | 'Not Configured' | 'Error' | 'Disabled'

export type OwaspCoverageStatus = 'Covered' | 'Partial' | 'Not Covered'

export type ReportFormat = 'HTML' | 'PDF'

// --- Wire <-> label maps -----------------------------------------------------

export const USER_ROLE_WIRE_TO_LABEL: Record<string, UserRole> = {
  admin: 'Admin',
  security_engineer: 'Security Engineer',
  developer: 'Developer',
  viewer: 'Viewer',
}
export const USER_ROLE_LABEL_TO_WIRE: Record<UserRole, string> = {
  Admin: 'admin',
  'Security Engineer': 'security_engineer',
  Developer: 'developer',
  Viewer: 'viewer',
}

export const PROJECT_ENVIRONMENT_WIRE_TO_LABEL: Record<string, ProjectEnvironment> = {
  local: 'Local',
  staging: 'Staging',
  qa: 'QA',
  internal: 'Internal',
}
export const PROJECT_ENVIRONMENT_LABEL_TO_WIRE: Record<ProjectEnvironment, string> = {
  Local: 'local',
  Staging: 'staging',
  QA: 'qa',
  Internal: 'internal',
}

export const PROJECT_STATUS_WIRE_TO_LABEL: Record<string, ProjectStatus> = {
  active: 'Active',
  archived: 'Archived',
}
export const PROJECT_STATUS_LABEL_TO_WIRE: Record<ProjectStatus, string> = {
  Active: 'active',
  Archived: 'archived',
}

export const RISK_LEVEL_WIRE_TO_LABEL: Record<string, RiskLevel> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
}

export const SCAN_TYPE_WIRE_TO_LABEL: Record<string, ScanType> = {
  passive_baseline_scan: 'Passive Baseline Scan',
  authenticated_scan: 'Authenticated Scan',
  api_scan: 'API Scan',
  full_local_staging_scan: 'Full Local/Staging Scan',
}
export const SCAN_TYPE_LABEL_TO_WIRE: Record<ScanType, string> = {
  'Passive Baseline Scan': 'passive_baseline_scan',
  'Authenticated Scan': 'authenticated_scan',
  'API Scan': 'api_scan',
  'Full Local/Staging Scan': 'full_local_staging_scan',
}

export const SCAN_STATUS_WIRE_TO_LABEL: Record<string, ScanStatus> = {
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}
export const SCAN_STATUS_LABEL_TO_WIRE: Record<ScanStatus, string> = {
  Queued: 'queued',
  Running: 'running',
  Completed: 'completed',
  Failed: 'failed',
  Cancelled: 'cancelled',
}

export const FINDING_SEVERITY_WIRE_TO_LABEL: Record<string, FindingSeverity> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  informational: 'Informational',
}
export const FINDING_SEVERITY_LABEL_TO_WIRE: Record<FindingSeverity, string> = {
  Critical: 'critical',
  High: 'high',
  Medium: 'medium',
  Low: 'low',
  Informational: 'informational',
}

export const FINDING_CONFIDENCE_WIRE_TO_LABEL: Record<string, FindingConfidence> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

export const FINDING_STATUS_WIRE_TO_LABEL: Record<string, FindingStatus> = {
  open: 'Open',
  in_review: 'In Review',
  fixed: 'Fixed',
  accepted_risk: 'Accepted Risk',
  false_positive: 'False Positive',
}
export const FINDING_STATUS_LABEL_TO_WIRE: Record<FindingStatus, string> = {
  Open: 'open',
  'In Review': 'in_review',
  Fixed: 'fixed',
  'Accepted Risk': 'accepted_risk',
  'False Positive': 'false_positive',
}

export const TOOL_STATUS_WIRE_TO_LABEL: Record<string, ToolStatus> = {
  connected: 'Connected',
  not_configured: 'Not Configured',
  error: 'Error',
  disabled: 'Disabled',
}

export const OWASP_COVERAGE_STATUS_WIRE_TO_LABEL: Record<string, OwaspCoverageStatus> = {
  covered: 'Covered',
  partial: 'Partial',
  not_covered: 'Not Covered',
}

export const REPORT_FORMAT_WIRE_TO_LABEL: Record<string, ReportFormat> = {
  html: 'HTML',
  pdf: 'PDF',
}

// --- Entities ------------------------------------------------------------------

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateUserRequest {
  email: string
  full_name: string
  password: string
  role: UserRole
}

export interface UpdateUserRequest {
  full_name?: string
  role?: UserRole
  is_active?: boolean
  password?: string
}

export interface AuthLoginRequest {
  email: string
  password: string
}

export interface AuthRegisterRequest {
  email: string
  full_name: string
  password: string
}

export interface AuthLoginResponse {
  // Tokens are set as httpOnly cookies (Set-Cookie), never included here.
  user: User
}

export interface DashboardSummary {
  total_projects: number
  total_scans: number
  open_findings: number
  critical_issues: number
  last_scan_status: ScanStatus | null
  average_risk_score: number
}

export interface DashboardRecentScan {
  id: string
  project_id: string
  scan_type: ScanType
  status: ScanStatus
  risk_score: number
  created_at: string
}

export type DashboardSeverityDistribution = Record<string, number>

export interface DashboardOwaspCoverageItem {
  code: string
  name: string
  coverage_status: OwaspCoverageStatus
  finding_count: number
}

export interface DashboardRiskTrendPoint {
  scan_id: string
  finished_at: string | null
  risk_score: number
}

export interface Project {
  id: string
  name: string
  target_url: string
  environment: ProjectEnvironment
  owner_id: string
  description: string | null
  status: ProjectStatus
  risk_level: RiskLevel
  risk_score: number
  scope_confirmed: boolean
  allowed_domain: string | null
  created_at: string
  updated_at: string
}

export interface CreateProjectRequest {
  name: string
  target_url: string
  environment: ProjectEnvironment
  description?: string
  scope_confirmed: boolean
}

export interface UpdateProjectRequest {
  name?: string
  target_url?: string
  environment?: ProjectEnvironment
  description?: string
  status?: ProjectStatus
  allowed_domain?: string
}

export interface AuthenticationConfig {
  login_url?: string
  test_username?: string
  test_password?: string
  session_cookie?: string
  notes?: string
}

export interface Scan {
  id: string
  project_id: string
  target_url: string
  scan_type: ScanType
  status: ScanStatus
  progress: number
  risk_score: number
  started_at: string | null
  finished_at: string | null
  duration_seconds: number | null
  zap_report_path: string | null
  error_message: string | null
  created_by: string
  safety_confirmed: boolean
  created_at: string
  updated_at: string
}

export interface CreateScanRequest {
  project_id: string
  scan_type: ScanType
  selected_owasp_categories?: string[]
  authentication_config?: AuthenticationConfig | null
  safety_confirmed: boolean
}

export interface ScanCreateResult {
  id: string
  project_id: string
  status: ScanStatus
  progress: number
  message: string
}

export interface ScanLogEntry {
  timestamp: string
  level: string
  message: string
}

export interface ScanSummary {
  scan_id: string
  status: ScanStatus
  risk_score: number
  total_findings: number
  findings_by_severity: Record<string, number>
  duration_seconds: number | null
}

export interface Finding {
  id: string
  scan_id: string
  project_id: string
  title: string
  description: string | null
  severity: FindingSeverity
  confidence: FindingConfidence
  owasp_category: string | null
  affected_url: string | null
  evidence: string | null
  impact: string | null
  recommendation: string | null
  references_json: Record<string, unknown> | null
  status: FindingStatus
  first_seen: string
  last_seen: string
  developer_notes: string | null
  false_positive_reason: string | null
  created_at: string
  updated_at: string
}

export interface UpdateFindingRequest {
  status?: FindingStatus
  developer_notes?: string
  false_positive_reason?: string
}

export interface Report {
  id: string
  scan_id: string
  project_id: string
  name: string
  format: ReportFormat
  file_path: string
  executive_summary: string | null
  risk_score: number
  total_findings: number
  generated_by: string
  generated_at: string
  created_at: string
}

export interface OWASPCategory {
  id: string
  code: string
  name: string
  description: string | null
  coverage_status: OwaspCoverageStatus
  recommended_checks_json: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export interface OWASPCoverageItem {
  code: string
  name: string
  coverage_status: OwaspCoverageStatus
  finding_count: number
}

export interface ToolIntegration {
  id: string
  name: string
  slug: string
  purpose: string | null
  status: ToolStatus
  version: string | null
  docker_image: string | null
  enabled: boolean
  timeout_seconds: number
  config_json: Record<string, unknown> | null
  last_used_at: string | null
  created_at: string
  updated_at: string
}

export interface UpdateToolRequest {
  enabled?: boolean
  timeout_seconds?: number
  config_json?: Record<string, unknown>
  docker_image?: string
}

export interface Setting {
  id: string
  key: string
  value_json: Record<string, unknown>
  description: string | null
  created_at: string
  updated_at: string
}

export interface SecurityScopeSettings {
  allow_localhost_targets: boolean
  allow_private_ip_ranges: boolean
  allow_approved_staging_domains: boolean
  block_public_internet_targets: boolean
  require_confirmation_before_active_scans: boolean
  approved_domains: string[]
}

export interface ScanDefaultSettings {
  default_scan_type: ScanType
  max_scan_duration_minutes: number
  enable_passive_checks: boolean
  enable_dependency_checks: boolean
  enable_secret_scanning: boolean
  auto_generate_report: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface ApiError {
  detail: string
  code?: string
  field?: string | null
  status: number
}
