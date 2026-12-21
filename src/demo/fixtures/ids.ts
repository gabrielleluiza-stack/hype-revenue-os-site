/**
 * Ids determinísticos para os dados fictícios: o mesmo registro tem o mesmo id a cada reinício,
 * o que deixa links e testes estáveis. Formato UUID válido: de<tipo>00<org>-0000-4000-8000-<n>.
 */
const KINDS = {
  organization: "01",
  profile: "02",
  department: "03",
  team: "04",
  job_position: "05",
  person: "06",
  team_membership: "07",
  role: "08",
  period: "09",
  cycle: "10",
  priority: "11",
  milestone: "12",
  priority_update: "13",
  metric: "14",
  metric_version: "15",
  metric_target: "16",
  metric_value: "17",
  scorecard: "18",
  scorecard_item: "19",
  issue: "20",
  task: "21",
  notification: "22",
  meeting_series: "23",
  meeting: "24",
  meeting_announcement: "25",
  meeting_discussion: "26",
  goal: "27",
  strategic_plan: "28",
  strategic_plan_version: "29",
} as const;

export type DemoIdKind = keyof typeof KINDS;

export function demoId(kind: DemoIdKind, org: number, n: number): string {
  return `de${KINDS[kind]}00${String(org).padStart(2, "0")}-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/** Instante fixo de criação dos dados semeados. */
export const SEEDED_AT = "2026-01-05T12:00:00.000Z";
