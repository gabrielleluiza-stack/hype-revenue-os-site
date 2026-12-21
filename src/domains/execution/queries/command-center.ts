import { authorize, can, type AuthzContext } from "@/core/authorization";

import { goalRef } from "../commands/goals";
import { meetingRef } from "../commands/meeting-shared";
import { OPEN_TASK, type ExecutionTables, type PriorityStatus } from "../types";
import { goalSubject } from "./goals";
import { memberName, priorityRef, today } from "./priorities";
import { issueRef, taskRef } from "./work-shared";

type Db = Readonly<ExecutionTables>;

const PRIORITY_ORDER: PriorityStatus[] = ["off_track", "on_track", "done", "not_done", "canceled"];

/**
 * Tela 12, Command Center fixo da E2 (seção 6 da spec): prioridades da empresa por status,
 * issues abertas por equipe e tarefas vencidas por pessoa. O painel da empresa vem do motor de
 * métricas e é composto na camada de aplicação. Tudo filtrado pelo escopo de leitura de quem vê.
 */
export function commandCenter(db: Db, ctx: AuthzContext, now = new Date()) {
  const org = ctx.organizationId;
  const todayStr = today(db, org, now);
  const cycle = db.execution_cycles.find((c) => c.organization_id === org && c.status === "active") ?? null;

  const companyPriorities = cycle
    ? db.priorities
        .filter((p) => p.organization_id === org && p.cycle_id === cycle.id && p.level === "company" && authorize(ctx, "execution.priority.read", priorityRef(p)))
        .map((p) => ({ id: p.id, title: p.title, status: p.status, ownerName: memberName(db, p.owner_user_id), dueOn: p.due_on }))
    : [];
  const prioritiesByStatus = PRIORITY_ORDER.map((status) => ({ status, items: companyPriorities.filter((p) => p.status === status) })).filter((g) => g.items.length);

  const openIssues = db.issues.filter((i) => i.organization_id === org && i.status === "open" && authorize(ctx, "execution.issue.read", issueRef(i)));
  const issuesByTeam = db.teams
    .filter((t) => t.organization_id === org && !t.archived_at)
    .map((t) => {
      const list = openIssues.filter((i) => i.team_id === t.id);
      return { teamId: t.id, teamName: t.name, weekly: list.filter((i) => i.horizon === "weekly").length, quarterly: list.filter((i) => i.horizon === "quarterly").length };
    })
    .filter((t) => t.weekly + t.quarterly > 0)
    .sort((a, b) => b.weekly + b.quarterly - (a.weekly + a.quarterly) || a.teamName.localeCompare(b.teamName, "pt-BR"));

  const overdue = db.tasks.filter((t) => t.organization_id === org && OPEN_TASK.includes(t.status) && t.due_on < todayStr && authorize(ctx, "execution.task.read", taskRef(t)));
  const byPerson = new Map<string, { userId: string; name: string; count: number; oldestDueOn: string }>();
  for (const t of overdue) {
    const cur = byPerson.get(t.assignee_user_id) ?? { userId: t.assignee_user_id, name: memberName(db, t.assignee_user_id), count: 0, oldestDueOn: t.due_on };
    cur.count++;
    if (t.due_on < cur.oldestDueOn) cur.oldestDueOn = t.due_on;
    byPerson.set(t.assignee_user_id, cur);
  }
  const overdueByPerson = [...byPerson.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"));

  const companyGoals = db.goals
    .filter((g) => g.organization_id === org && g.status === "active" && !g.department_id && !g.team_id && authorize(ctx, "execution.goal.read", goalRef(g)))
    .sort((a, b) => a.ends_on.localeCompare(b.ends_on))
    .map((g) => ({ id: g.id, title: g.title, endsOn: g.ends_on, metricId: g.metric_id, subject: goalSubject(g), successCriteria: g.success_criteria }));

  const plan = db.strategic_plans.find((p) => p.organization_id === org);
  const published = plan?.published_version ? db.strategic_plan_versions.find((v) => v.plan_id === plan.id && v.version === plan.published_version) : undefined;

  // Orientação de configuração inicial (estado vazio da tela 12): o que ainda falta montar.
  const setup = [
    { key: "cycle", label: "Abrir o trimestre", done: Boolean(cycle), path: "execucao/planejamento", allowed: can(ctx, "execution.cycle.manage") },
    { key: "priorities", label: "Definir as prioridades da empresa", done: companyPriorities.length > 0, path: "execucao/prioridades/nova", allowed: can(ctx, "execution.priority.create") },
    { key: "goals", label: "Desdobrar os objetivos", done: db.goals.some((g) => g.organization_id === org), path: "metas/objetivos/novo", allowed: can(ctx, "execution.goal.manage") },
    { key: "plan", label: "Publicar o Plano Estratégico", done: Boolean(published), path: "execucao/plano", allowed: can(ctx, "execution.plan.manage") },
    { key: "meetings", label: "Configurar a reunião semanal de uma equipe", done: db.meeting_series.some((s) => s.organization_id === org), path: "execucao/reunioes/serie/nova", allowed: can(ctx, "execution.meeting.manage") },
  ];

  const nextMeeting =
    db.meetings
      .filter((m) => m.organization_id === org && (m.status === "scheduled" || m.status === "in_progress") && authorize(ctx, "execution.meeting.read", meetingRef(m)))
      .sort((a, b) => (a.status === "in_progress" ? -1 : 0) - (b.status === "in_progress" ? -1 : 0) || a.scheduled_for.localeCompare(b.scheduled_for))[0] ?? null;
  const orgRow = db.organizations.find((o) => o.id === org)!;

  return {
    today: todayStr,
    timezone: orgRow.timezone,
    nextMeeting: nextMeeting
      ? { id: nextMeeting.id, status: nextMeeting.status, scheduledFor: nextMeeting.scheduled_for, teamName: db.teams.find((t) => t.id === nextMeeting.team_id)?.name ?? "Equipe removida" }
      : null,
    cycle: cycle ? { id: cycle.id, name: cycle.name, endsOn: cycle.ends_on } : null,
    prioritiesByStatus,
    companyPriorityCount: companyPriorities.length,
    issuesByTeam,
    overdueByPerson,
    overdueTotal: overdue.length,
    companyGoals,
    plan: published ? { version: published.version, publishedAt: published.published_at, purpose: published.content.purpose ?? null, longTermGoal: published.content.long_term_goal?.text ?? null } : null,
    setup,
  };
}
