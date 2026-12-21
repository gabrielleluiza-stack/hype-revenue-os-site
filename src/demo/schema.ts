/**
 * Forma do banco de demonstração (D-12). Tabelas e colunas seguem
 * docs/04-data/data-dictionary-foundation.md, para que a troca pelo Supabase (Etapa 6)
 * mude o adaptador e não os nomes. Datas em ISO 8601 (texto).
 */

export type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  status: "trial" | "active" | "suspended" | "archived";
  timezone: string;
  locale: string;
  default_currency: string;
  week_starts_on: number;
  fiscal_year_start_month: number;
  is_platform_owner: boolean;
  /** Campos livres validados por esquema; aqui, só a descrição de demonstração. */
  settings: { segment?: string };
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  avatar_path: string | null;
  locale: string;
  created_at: string;
  updated_at: string;
};

export type MemberType = "internal" | "external_consultant";

export type OrganizationMemberRow = {
  organization_id: string;
  user_id: string;
  member_type: MemberType;
  status: "active" | "suspended" | "removed";
  expires_at: string | null;
  invited_by: string | null;
  joined_at: string;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DepartmentRow = {
  id: string;
  organization_id: string;
  name: string;
  parent_id: string | null;
  head_person_id: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type TeamRow = {
  id: string;
  organization_id: string;
  department_id: string;
  name: string;
  lead_person_id: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type Seniority = "intern" | "junior" | "mid" | "senior" | "lead" | "head" | "executive";
export type SalesFunction = "sdr" | "bdr" | "closer" | "account_manager" | "sales_manager";

export type JobPositionRow = {
  id: string;
  organization_id: string;
  name: string;
  seniority: Seniority | null;
  sales_function: SalesFunction | null;
  description: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type EmploymentStatus = "active" | "on_leave" | "terminated";

export type OrgPersonRow = {
  id: string;
  organization_id: string;
  user_id: string | null;
  full_name: string;
  work_email: string | null;
  job_position_id: string | null;
  department_id: string | null;
  manager_person_id: string | null;
  employment_status: EmploymentStatus;
  started_on: string | null;
  ended_on: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type TeamMembershipRow = {
  id: string;
  organization_id: string;
  team_id: string;
  person_id: string;
  role_in_team: "member" | "lead";
  started_on: string;
  ended_on: string | null;
};

export type RoleRow = {
  id: string;
  organization_id: string;
  key: string;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type RolePermissionRow = {
  organization_id: string;
  role_id: string;
  permission_key: string;
  scope: string;
};

export type MemberRoleRow = {
  organization_id: string;
  user_id: string;
  role_id: string;
  granted_by: string;
  granted_at: string;
};

/** audit.audit_log: registro append-only de quem mudou o quê. Só colunas alteradas em old/new. */
export type AuditLogRow = {
  id: number;
  organization_id: string | null;
  occurred_at: string;
  actor_type: "user" | "service" | "agent" | "system";
  actor_user_id: string | null;
  access_grant_id: string | null;
  action: string;
  table_name: string | null;
  record_id: string | null;
  changed_columns: string[] | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  request_id: string | null;
};

/** outbox_events: evento de domínio gravado na mesma transação do comando. */
export type OutboxEventRow = {
  id: string;
  organization_id: string;
  event_type: string;
  event_version: number;
  aggregate_type: string;
  aggregate_id: string;
  payload: Record<string, unknown>;
  idempotency_key: string;
  actor_user_id: string | null;
  occurred_at: string;
  dispatched_at: string | null;
};


/* ---------- E2 Execução (docs/04-data/data-dictionary-e2.md) ---------- */

export type OrgPeriodRow = {
  id: string;
  organization_id: string;
  period_type: "week" | "month" | "quarter" | "fiscal_year";
  starts_on: string;
  ends_on: string;
  label: string;
  created_at: string;
  updated_at: string;
};

export type CycleStatus = "planned" | "active" | "closed";

export type ExecutionCycleRow = {
  id: string;
  organization_id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  status: CycleStatus;
  closed_at: string | null;
  closed_by: string | null;
  created_at: string;
  updated_at: string;
};

export type PriorityStatus = "on_track" | "off_track" | "done" | "not_done" | "canceled";
export type PriorityLevel = "company" | "department" | "team" | "individual";

export type PriorityRow = {
  id: string;
  organization_id: string;
  cycle_id: string;
  title: string;
  description: string | null;
  success_criteria: string;
  owner_user_id: string;
  level: PriorityLevel;
  department_id: string | null;
  team_id: string | null;
  goal_id: string | null;
  status: PriorityStatus;
  due_on: string;
  last_update_at: string | null;
  closed_at: string | null;
  closed_by: string | null;
  close_note: string | null;
  /** RN-EXE-026. */
  copied_from_id: string | null;
  /** Usada pelo escopo `own` da matriz (scope_columns de execution.priority.*). */
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type PriorityMilestoneRow = {
  id: string;
  organization_id: string;
  priority_id: string;
  title: string;
  due_on: string;
  done_at: string | null;
  done_by: string | null;
  position: number;
  created_at: string;
  updated_at: string;
};

/** Imutável. */
export type PriorityUpdateRow = {
  id: string;
  organization_id: string;
  priority_id: string;
  author_user_id: string;
  status: PriorityStatus;
  note: string | null;
  created_at: string;
};

/* ---------- Métricas, metas e painéis (dicionário E2, 3.2; ADR-008) ---------- */

export type MetricUnit = "count" | "currency" | "percent" | "duration_minutes" | "number";
export type MetricDirection = "higher_is_better" | "lower_is_better";
export type MetricPeriodicity = "week" | "month" | "quarter";
export type MetricRollup = "sum" | "avg" | "last" | "max" | "min";
export type MetricSourceType = "manual" | "formula" | "system";
export type MetricFormula = {
  op: "ratio" | "sum" | "difference" | "product";
  operands: string[];
  multiplier?: number;
};

/** Sujeito: empresa (tudo nulo), departamento, equipe ou pessoa. num_nonnulls(...) <= 1. */
export type Subject = {
  department_id: string | null;
  team_id: string | null;
  person_id: string | null;
};

export type MetricDefinitionRow = {
  id: string;
  organization_id: string;
  key: string;
  name: string;
  description: string | null;
  unit: MetricUnit;
  currency: string | null;
  decimals: number;
  direction: MetricDirection;
  periodicity: MetricPeriodicity;
  rollup: MetricRollup;
  source_type: MetricSourceType;
  formula: MetricFormula | null;
  system_calculator: string | null;
  system_params: Record<string, unknown> | null;
  default_owner_user_id: string | null;
  version: number;
  /** Unidade dona da definição, usada pelo escopo `department` de metrics.definition.manage (matriz). */
  department_id: string | null;
  team_id: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Imutável. */
export type MetricDefinitionVersionRow = {
  id: string;
  organization_id: string;
  metric_id: string;
  version: number;
  snapshot: Record<string, unknown>;
  created_by: string;
  created_at: string;
};

export type MetricTargetRow = Subject & {
  id: string;
  organization_id: string;
  metric_id: string;
  period_id: string;
  target_value: number;
  tolerance_pct: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

/** Imutável, salvo is_current (ADR-008). */
export type MetricValueRow = Subject & {
  id: string;
  organization_id: string;
  metric_id: string;
  period_id: string;
  value: number;
  source: MetricSourceType;
  definition_version: number;
  entered_by: string | null;
  note: string | null;
  supersedes_id: string | null;
  correction_reason: string | null;
  is_current: boolean;
  created_at: string;
};

export type ScorecardRow = {
  id: string;
  organization_id: string;
  name: string;
  team_id: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ScorecardItemRow = Subject & {
  id: string;
  organization_id: string;
  scorecard_id: string;
  metric_id: string;
  owner_user_id: string;
  position: number;
  created_at: string;
  updated_at: string;
};

/* ---------- Issues, tarefas e notificações (dicionário E2, 3.4 e 3.5; ADR-007) ---------- */

export type IssueHorizon = "weekly" | "quarterly";
export type IssueStatus = "open" | "resolved" | "dropped";
export type IssueSource = "manual" | "meeting" | "metric" | "priority" | "task";

export type IssueRow = {
  id: string;
  organization_id: string;
  team_id: string;
  horizon: IssueHorizon;
  title: string;
  description: string | null;
  raised_by: string;
  owner_user_id: string | null;
  source: IssueSource;
  /** Vínculos opcionais; no máximo um (num_nonnulls <= 1). */
  priority_id: string | null;
  metric_id: string | null;
  goal_id: string | null;
  /** 1 a 3 = top 3 da próxima discussão; único por (team_id, rank) entre as abertas. */
  rank: number | null;
  status: IssueStatus;
  resolution: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  resolved_in_meeting_id: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskStatus = "open" | "in_progress" | "blocked" | "done" | "canceled";
export type TaskPriority = "low" | "normal" | "high" | "urgent";
export type TaskOrigin = "manual" | "meeting" | "priority" | "issue" | "development_plan" | "crm" | "automation" | "agent";

export type TaskRow = {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  assignee_user_id: string;
  created_by: string;
  team_id: string | null;
  due_on: string;
  priority: TaskPriority;
  status: TaskStatus;
  completion_criteria: string | null;
  origin_type: TaskOrigin;
  origin_ref: string | null;
  /** Contexto: a reunião em que nasceu ou é revista. Fora da regra de vínculo único (D-18). */
  meeting_id: string | null;
  /** Vínculos tipados da E2; no máximo um: num_nonnulls(priority_id, issue_id, goal_id) <= 1 (ADR-007, D-18). */
  priority_id: string | null;
  issue_id: string | null;
  goal_id: string | null;
  completed_at: string | null;
  completed_by: string | null;
  canceled_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskDependencyRow = { organization_id: string; task_id: string; depends_on_task_id: string };

export type NotificationRow = {
  id: string;
  organization_id: string;
  recipient_user_id: string;
  type: string;
  title: string;
  body: string | null;
  link_path: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  email_sent_at: string | null;
  created_at: string;
};

export type MeetingBlockType = "opening" | "indicators" | "priorities" | "announcements" | "tasks_review" | "issues" | "closing";
/** Bloco da pauta. `started_at` só existe na cópia da reunião: marca quando o bloco começou (cronômetro, RN-EXE-042). */
export type MeetingBlock = { type: MeetingBlockType; label: string; minutes: number; started_at?: string | null };

export type MeetingSeriesRow = {
  id: string;
  organization_id: string;
  team_id: string;
  name: string;
  /** 1 = segunda ... 7 = domingo (ISO). */
  weekday: number;
  /** "HH:MM", no fuso da organização. */
  start_time: string;
  duration_minutes: number;
  facilitator_user_id: string;
  note_taker_user_id: string | null;
  agenda_template: MeetingBlock[];
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MeetingStatus = "scheduled" | "in_progress" | "completed" | "canceled";

export type MeetingRow = {
  id: string;
  organization_id: string;
  series_id: string | null;
  team_id: string;
  scheduled_for: string;
  status: MeetingStatus;
  facilitator_user_id: string;
  agenda: MeetingBlock[];
  current_block: number | null;
  started_at: string | null;
  ended_at: string | null;
  notes: string | null;
  average_rating: number | null;
  created_at: string;
  updated_at: string;
};

export type MeetingAttendance = "present" | "absent" | "excused";
export type MeetingAttendeeRow = {
  organization_id: string;
  meeting_id: string;
  user_id: string;
  attendance: MeetingAttendance;
  rating: number | null;
  rating_comment: string | null;
};

export type MeetingAnnouncementKind = "customer" | "team" | "general";
export type MeetingAnnouncementRow = {
  id: string;
  organization_id: string;
  meeting_id: string;
  author_user_id: string;
  kind: MeetingAnnouncementKind;
  text: string;
  converted_issue_id: string | null;
  created_at: string;
};

export type MeetingIssueOutcome = "resolved" | "carried_over" | "dropped";
export type MeetingIssueDiscussionRow = {
  id: string;
  organization_id: string;
  meeting_id: string;
  issue_id: string;
  outcome: MeetingIssueOutcome;
  discussed_at: string;
};

/* ---------- Objetivos e Plano Estratégico (dicionário E2, 3.1 e 3.5) ---------- */

export type GoalType = "result" | "activity" | "quality" | "strategic";
export type GoalStatus = "draft" | "active" | "achieved" | "not_achieved" | "canceled";

export type GoalRow = {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  goal_type: GoalType;
  /** FKc, sem ciclos, profundidade máxima 5. */
  parent_goal_id: string | null;
  owner_user_id: string;
  department_id: string | null;
  team_id: string | null;
  metric_id: string | null;
  starts_on: string;
  ends_on: string;
  /** Obrigatório se metric_id for nulo. */
  success_criteria: string | null;
  status: GoalStatus;
  status_reason: string | null;
  closed_at: string | null;
  closed_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

/** Conteúdo do Plano Estratégico: seções com nomes próprios do produto (D-11), todas opcionais. */
export type StrategicPlanContent = {
  values?: { name: string; description: string }[];
  purpose?: string;
  niche?: string;
  long_term_goal?: { text: string; target_date?: string };
  three_year_outlook?: { date?: string; revenue?: string; profit?: string; measures?: string; items?: string[] };
  annual_plan?: { date?: string; revenue?: string; profit?: string; measures?: string; goal_ids?: string[] };
  target_market?: string;
  differentiators?: string[];
};

export type StrategicPlanRow = {
  id: string;
  organization_id: string;
  draft: StrategicPlanContent;
  published_version: number | null;
  published_at: string | null;
  published_by: string | null;
  created_at: string;
  updated_at: string;
};

export type StrategicPlanVersionRow = {
  id: string;
  organization_id: string;
  plan_id: string;
  version: number;
  content: StrategicPlanContent;
  published_by: string;
  published_at: string;
  change_note: string;
};

export type DemoDatabase = {
  organizations: OrganizationRow[];
  profiles: ProfileRow[];
  organization_members: OrganizationMemberRow[];
  departments: DepartmentRow[];
  teams: TeamRow[];
  job_positions: JobPositionRow[];
  org_people: OrgPersonRow[];
  team_memberships: TeamMembershipRow[];
  roles: RoleRow[];
  role_permissions: RolePermissionRow[];
  member_roles: MemberRoleRow[];
  audit_log: AuditLogRow[];
  outbox_events: OutboxEventRow[];
  org_periods: OrgPeriodRow[];
  execution_cycles: ExecutionCycleRow[];
  priorities: PriorityRow[];
  priority_milestones: PriorityMilestoneRow[];
  priority_updates: PriorityUpdateRow[];
  metric_definitions: MetricDefinitionRow[];
  metric_definition_versions: MetricDefinitionVersionRow[];
  metric_targets: MetricTargetRow[];
  metric_values: MetricValueRow[];
  scorecards: ScorecardRow[];
  scorecard_items: ScorecardItemRow[];
  issues: IssueRow[];
  tasks: TaskRow[];
  task_dependencies: TaskDependencyRow[];
  notifications: NotificationRow[];
  meeting_series: MeetingSeriesRow[];
  meetings: MeetingRow[];
  meeting_attendees: MeetingAttendeeRow[];
  meeting_announcements: MeetingAnnouncementRow[];
  meeting_issue_discussions: MeetingIssueDiscussionRow[];
  goals: GoalRow[];
  strategic_plans: StrategicPlanRow[];
  strategic_plan_versions: StrategicPlanVersionRow[];
};
