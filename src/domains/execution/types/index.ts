import type { DemoDatabase, GoalStatus, GoalType, IssueHorizon, IssueStatus, MeetingAnnouncementKind, MeetingAttendance, MeetingBlock, MeetingBlockType, MeetingIssueOutcome, MeetingStatus, PriorityLevel, PriorityStatus, TaskOrigin, TaskPriority, TaskStatus } from "@/demo/schema";

export type { CommandResult } from "@/core/commands";
export type { CycleStatus, GoalStatus, GoalType, StrategicPlanContent, IssueHorizon, IssueStatus, MeetingAnnouncementKind, MeetingAttendance, MeetingBlock, MeetingBlockType, MeetingIssueOutcome, MeetingStatus, PriorityLevel, PriorityStatus, TaskOrigin, TaskPriority, TaskStatus } from "@/demo/schema";

/** Tabelas que o domínio de execução lê e escreve (dicionário E2 e as da Fundação que ele consulta). */
export type ExecutionTables = Pick<
  DemoDatabase,
  | "organizations"
  | "profiles"
  | "organization_members"
  | "departments"
  | "teams"
  | "org_people"
  | "team_memberships"
  | "org_periods"
  | "execution_cycles"
  | "priorities"
  | "priority_milestones"
  | "priority_updates"
  | "issues"
  | "tasks"
  | "task_dependencies"
  | "notifications"
  | "meeting_series"
  | "meetings"
  | "meeting_attendees"
  | "meeting_announcements"
  | "meeting_issue_discussions"
  | "goals"
  | "metric_definitions"
  | "strategic_plans"
  | "strategic_plan_versions"
  | "audit_log"
  | "outbox_events"
>;

export const PRIORITY_STATUS_LABEL: Record<PriorityStatus, string> = {
  on_track: "No rumo",
  off_track: "Fora do rumo",
  done: "Concluída",
  not_done: "Não concluída",
  canceled: "Cancelada",
};

export const PRIORITY_LEVEL_LABEL: Record<PriorityLevel, string> = {
  company: "Empresa",
  department: "Departamento",
  team: "Equipe",
  individual: "Individual",
};

export const OPEN_PRIORITY: readonly PriorityStatus[] = ["on_track", "off_track"];
export const CLOSED_PRIORITY: readonly PriorityStatus[] = ["done", "not_done", "canceled"];

/** RN-EXE-022: dias sem atualização a partir dos quais a prioridade fica destacada. */
export const STALE_AFTER_DAYS = 8;
/** RN-EXE-021: limite de foco padrão (configurável em organizations.settings). */
export const DEFAULT_FOCUS_LIMIT = 7;

export type CycleView = {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  status: "planned" | "active" | "closed";
};

export type PriorityListItem = {
  id: string;
  title: string;
  level: PriorityLevel;
  status: PriorityStatus;
  ownerUserId: string;
  ownerName: string;
  unitName: string | null;
  teamId: string | null;
  departmentId: string | null;
  dueOn: string;
  daysSinceUpdate: number | null;
  stale: boolean;
  milestones: { done: number; total: number };
  copiedFromId: string | null;
};

export type PriorityDetail = PriorityListItem & {
  description: string | null;
  successCriteria: string;
  closeNote: string | null;
  closedAt: string | null;
  cycle: CycleView;
  milestoneList: { id: string; title: string; dueOn: string; done: boolean }[];
  updates: { id: string; authorName: string; status: PriorityStatus; note: string | null; createdAt: string }[];
  can: { update: boolean; close: boolean; reopen: boolean };
};

export const ISSUE_STATUS_LABEL: Record<IssueStatus, string> = { open: "Aberta", resolved: "Resolvida", dropped: "Descartada" };
export const ISSUE_HORIZON_LABEL: Record<IssueHorizon, string> = { weekly: "Semanal", quarterly: "Trimestral" };
/** RN-EXE-031: posições do top 3 por equipe. */
export const ISSUE_RANKS = [1, 2, 3] as const;
/** RN-EXE-033: dias a partir dos quais uma issue semanal aberta é sinalizada no planejamento. */
export const OLD_ISSUE_DAYS = 30;

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  open: "Aberta",
  in_progress: "Em andamento",
  blocked: "Bloqueada",
  done: "Concluída",
  canceled: "Cancelada",
};
export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = { low: "Baixa", normal: "Normal", high: "Alta", urgent: "Urgente" };
export const TASK_ORIGIN_LABEL: Record<TaskOrigin, string> = {
  manual: "Avulsa",
  meeting: "Reunião",
  priority: "Prioridade",
  issue: "Issue",
  development_plan: "Plano de desenvolvimento",
  crm: "CRM",
  automation: "Automação",
  agent: "Agente de IA",
};
export const OPEN_TASK: readonly TaskStatus[] = ["open", "in_progress", "blocked"];
/** Máquina de estados da tarefa (spec E2, seção 5), sem `done` e `canceled`, que têm regras próprias. */
export const TASK_MOVES: Record<TaskStatus, TaskStatus[]> = {
  open: ["in_progress", "blocked", "done"],
  in_progress: ["open", "blocked", "done"],
  blocked: ["open", "in_progress"],
  done: [],
  canceled: [],
};
/** Até quantas tarefas a resolução de uma issue cria de uma vez (tela 6). */
export const RESOLUTION_TASK_SLOTS = 3;

/* ---------- Reunião Semanal de Gestão (glossário: nunca o nome de terceiros) ---------- */

export const MEETING_BLOCK_TYPES: readonly MeetingBlockType[] = ["opening", "indicators", "priorities", "announcements", "tasks_review", "issues", "closing"];
export const MEETING_BLOCK_LABEL: Record<MeetingBlockType, string> = {
  opening: "Abertura",
  indicators: "Indicadores",
  priorities: "Prioridades",
  announcements: "Avisos",
  tasks_review: "Revisão de tarefas",
  issues: "Issues",
  closing: "Fechamento",
};
/** Modelo da Hype para uma série nova: blocos e tempos são da empresa e podem ser mudados (D-11). */
export const DEFAULT_AGENDA: MeetingBlock[] = [
  { type: "opening", label: MEETING_BLOCK_LABEL.opening, minutes: 5 },
  { type: "indicators", label: MEETING_BLOCK_LABEL.indicators, minutes: 10 },
  { type: "priorities", label: MEETING_BLOCK_LABEL.priorities, minutes: 10 },
  { type: "announcements", label: MEETING_BLOCK_LABEL.announcements, minutes: 5 },
  { type: "tasks_review", label: MEETING_BLOCK_LABEL.tasks_review, minutes: 10 },
  { type: "issues", label: MEETING_BLOCK_LABEL.issues, minutes: 45 },
  { type: "closing", label: MEETING_BLOCK_LABEL.closing, minutes: 5 },
];
export const MEETING_STATUS_LABEL: Record<MeetingStatus, string> = {
  scheduled: "Agendada",
  in_progress: "Em andamento",
  completed: "Encerrada",
  canceled: "Cancelada",
};
export const ATTENDANCE_LABEL: Record<MeetingAttendance, string> = { present: "Presente", absent: "Ausente", excused: "Justificada" };
export const ANNOUNCEMENT_KIND_LABEL: Record<MeetingAnnouncementKind, string> = { customer: "Cliente", team: "Equipe", general: "Geral" };
export const ISSUE_OUTCOME_LABEL: Record<MeetingIssueOutcome, string> = { resolved: "Resolvida", carried_over: "Fica para a próxima", dropped: "Descartada" };
export const WEEKDAY_LABEL: Record<number, string> = { 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado", 7: "Domingo" };
/** RN-EXE-043: prazo padrão das tarefas criadas na reunião. */
export const MEETING_TASK_DEFAULT_DAYS = 7;
/** RN-EXE-047: horas depois das quais o worker encerra uma reunião esquecida. */
export const MEETING_STALE_HOURS = 4;
/** RN-EXE-045: notas abaixo disso pedem um comentário (opcional). */
export const RATING_COMMENT_BELOW = 8;
/** RN-EXE-048: a próxima reunião da série nasce até 7 dias antes da data. */
export const MEETING_LEAD_DAYS = 7;

/* ---------- Objetivos (HU-EXE-13) ---------- */

export const GOAL_TYPE_LABEL: Record<GoalType, string> = { result: "Resultado", activity: "Atividade", quality: "Qualidade", strategic: "Estratégico" };
export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = {
  draft: "Rascunho",
  active: "Ativo",
  achieved: "Atingido",
  not_achieved: "Não atingido",
  canceled: "Cancelado",
};
/** Dicionário E2: profundidade máxima da árvore de objetivos. */
export const MAX_GOAL_DEPTH = 5;

/* ---------- Plano Estratégico (HU-EXE-14) ---------- */

/** Seções na ordem e com os rótulos do produto (D-11, RN-EXE-062). Os exemplos são escritos pela Hype. */
export const PLAN_SECTIONS = [
  { key: "purpose", label: "Propósito", example: "Ajudar empresas de software a vender com previsibilidade, sem depender de heróis." },
  { key: "values", label: "Valores", example: "Uma linha por valor, no formato “Nome: o que significa na prática”. Ex.: Cliente no centro: decidimos olhando o uso real do produto." },
  { key: "niche", label: "Foco de mercado", example: "Empresas de software B2B entre 20 e 200 pessoas, com venda consultiva." },
  { key: "long_term_goal", label: "Meta de longo prazo", example: "Ser a plataforma de gestão comercial mais usada por empresas de software no Brasil até 2035." },
  { key: "three_year_outlook", label: "Retrato em 3 anos", example: "Data, receita, lucro, medidas e até 15 frases sobre como a empresa estará." },
  { key: "annual_plan", label: "Plano do ano", example: "Data, receita, lucro, medidas e os objetivos do ano." },
  { key: "target_market", label: "Público-alvo", example: "Diretores comerciais e fundadores que ainda acompanham as vendas em planilha." },
  { key: "differentiators", label: "Diferenciais", example: "Até 5, um por linha. Ex.: Implantação em duas semanas, com acompanhamento da Hype." },
] as const;
export type PlanSectionKey = (typeof PLAN_SECTIONS)[number]["key"];
export const MAX_PLAN_VALUES = 7;
export const MAX_PLAN_ITEMS = 15;
export const MAX_PLAN_DIFFERENTIATORS = 5;
