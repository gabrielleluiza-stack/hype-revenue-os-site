import type {
  DemoDatabase,
  MetricDirection,
  MetricRollup,
  MetricSourceType,
  MetricUnit,
} from "@/demo/schema";

import type { ValueStatus } from "../status";

export type { CommandResult } from "@/core/commands";
export type {
  MetricDirection,
  MetricRollup,
  MetricSourceType,
  MetricUnit,
  Subject,
} from "@/demo/schema";
export type { ValueStatus } from "../status";

/** Tabelas que o motor de métricas lê e escreve (dicionário E2, 3.2) e as da Fundação que ele consulta. */
export type MetricsTables = Pick<
  DemoDatabase,
  | "organizations"
  | "profiles"
  | "organization_members"
  | "departments"
  | "teams"
  | "org_people"
  | "team_memberships"
  | "org_periods"
  | "metric_definitions"
  | "metric_definition_versions"
  | "metric_targets"
  | "metric_values"
  | "scorecards"
  | "scorecard_items"
  | "audit_log"
  | "outbox_events"
>;

export const UNIT_LABEL: Record<MetricUnit, string> = {
  count: "Quantidade",
  currency: "Moeda",
  percent: "Percentual",
  duration_minutes: "Duração (minutos)",
  number: "Número",
};

export const DIRECTION_LABEL: Record<MetricDirection, string> = {
  higher_is_better: "Quanto maior, melhor",
  lower_is_better: "Quanto menor, melhor",
};

export const ROLLUP_LABEL: Record<MetricRollup, string> = {
  sum: "Soma",
  avg: "Média",
  last: "Último valor",
  max: "Maior valor",
  min: "Menor valor",
};

export const SOURCE_LABEL: Record<MetricSourceType, string> = {
  manual: "Lançamento manual",
  formula: "Fórmula",
  system: "Automática (CRM e outros módulos)",
};

export const VALUE_STATUS_LABEL: Record<ValueStatus, string> = {
  on_track: "Na meta",
  at_risk: "Atenção",
  off_track: "Fora da meta",
  no_data: "Sem valor",
};

export const FORMULA_OP_LABEL = {
  ratio: "Divisão (A ÷ B)",
  sum: "Soma",
  difference: "Diferença (A − B)",
  product: "Produto (A × B)",
} as const;

/** HU-EXE-04: limite de linhas por painel (dicionário E2). */
export const MAX_SCORECARD_ITEMS = 25;
/** RN-EXE-011: semanas anteriores à corrente que aceitam lançamento sem escopo `org`. */
export const BACKFILL_PERIODS = 4;
/** Tela 3: semanas mostradas na grade. */
export const GRID_WEEKS = 13;

export type SubjectKind = "company" | "department" | "team" | "person";

export type SubjectView = {
  kind: SubjectKind;
  label: string;
  department_id: string | null;
  team_id: string | null;
  person_id: string | null;
};

export type MetricView = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  unit: MetricUnit;
  currency: string | null;
  decimals: number;
  direction: MetricDirection;
  rollup: MetricRollup;
  sourceType: MetricSourceType;
  version: number;
  unitName: string | null;
  formulaText: string | null;
  archived: boolean;
};

export type GridCell = {
  periodId: string;
  value: number | null;
  display: string;
  target: number | null;
  targetDisplay: string | null;
  status: ValueStatus | null;
  corrected: boolean;
  /** RN-EXE-016: a versão da definição mudou a partir desta semana. */
  versionBreak: boolean;
  canEnter: boolean;
};

export type GridRow = {
  itemId: string;
  metric: MetricView;
  subject: SubjectView;
  ownerUserId: string;
  ownerName: string;
  cells: GridCell[];
};

export type GridWeek = {
  id: string;
  label: string;
  shortLabel: string;
  startsOn: string;
  endsOn: string;
  current: boolean;
};
