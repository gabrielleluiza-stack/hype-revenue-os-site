import { addDays, daysBetween, localDate, weekOf } from "@/core/calendar";
import { authorize, can, type AuthzContext } from "@/core/authorization";
import type { IssueRow, TaskOrigin, TaskRow } from "@/demo/schema";

import { OLD_ISSUE_DAYS, OPEN_TASK, TASK_MOVES, type ExecutionTables } from "../types";
import { activeMembers, issueRef, taskRef, teamName, userInScope } from "./work-shared";

type Db = Readonly<ExecutionTables>;

const name = (db: Db, userId: string | null) => (userId ? (db.profiles.find((p) => p.id === userId)?.full_name ?? "Pessoa removida") : null);
const orgToday = (db: Db, orgId: string, now: Date) => {
  const org = db.organizations.find((o) => o.id === orgId)!;
  return { org, today: localDate(now, org.timezone) };
};

function issueItem(db: Db, i: IssueRow, today: string) {
  const age = daysBetween(i.created_at.slice(0, 10), today);
  return {
    id: i.id,
    title: i.title,
    horizon: i.horizon,
    status: i.status,
    rank: i.rank,
    raisedBy: name(db, i.raised_by)!,
    ownerName: name(db, i.owner_user_id),
    ageDays: age,
    old: i.status === "open" && i.horizon === "weekly" && age > OLD_ISSUE_DAYS,
    tasks: db.tasks.filter((t) => t.issue_id === i.id).length,
    resolvedAt: i.resolved_at,
  };
}

/** Equipes cujas issues a pessoa vê, com a dela primeiro. */
function issueTeams(db: Db, ctx: AuthzContext) {
  return db.teams
    .filter((t) => t.organization_id === ctx.organizationId && t.archived_at === null)
    .filter((t) => authorize(ctx, "execution.issue.read", { teamId: t.id }))
    .map((t) => ({ id: t.id, name: t.name, mine: ctx.teamIds.has(t.id) }))
    .sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name, "pt-BR"));
}

/** Tela 6: issues da equipe, listas semanal e trimestral, top 3 (RN-EXE-031) e encerradas recentes. */
export function issuesBoard(db: Db, ctx: AuthzContext, opts: { teamId?: string } = {}, now = new Date()) {
  const teams = issueTeams(db, ctx);
  const team = teams.find((t) => t.id === opts.teamId) ?? teams[0] ?? null;
  const { today } = orgToday(db, ctx.organizationId, now);
  const all = team
    ? db.issues.filter((i) => i.organization_id === ctx.organizationId && i.team_id === team.id).filter((i) => authorize(ctx, "execution.issue.read", issueRef(i)))
    : [];
  const open = all.filter((i) => i.status === "open");
  const byRank = (a: IssueRow, b: IssueRow) => (a.rank ?? 9) - (b.rank ?? 9) || a.created_at.localeCompare(b.created_at);
  return {
    teams,
    team,
    weekly: open.filter((i) => i.horizon === "weekly").sort(byRank).map((i) => issueItem(db, i, today)),
    quarterly: open.filter((i) => i.horizon === "quarterly").sort(byRank).map((i) => issueItem(db, i, today)),
    closed: all
      .filter((i) => i.status !== "open")
      .sort((a, b) => (b.resolved_at ?? "").localeCompare(a.resolved_at ?? ""))
      .slice(0, 10)
      .map((i) => issueItem(db, i, today)),
    ranksTaken: open.filter((i) => i.rank !== null).map((i) => i.rank!),
    canCreate: team ? authorize(ctx, "execution.issue.create", { teamId: team.id, ownerUserIds: [ctx.userId] }) : false,
    canResolve: team ? authorize(ctx, "execution.issue.resolve", { teamId: team.id }) : false,
  };
}

/** Detalhe da issue. null fora da organização ou do escopo (a rota responde 404, HU-EXE-08). */
export function issueDetail(db: Db, ctx: AuthzContext, issueId: string, now = new Date()) {
  const i = db.issues.find((x) => x.id === issueId && x.organization_id === ctx.organizationId);
  if (!i || !authorize(ctx, "execution.issue.read", issueRef(i))) return null;
  const { today } = orgToday(db, ctx.organizationId, now);
  const priority = i.priority_id ? db.priorities.find((p) => p.id === i.priority_id) : null;
  const canResolve = authorize(ctx, "execution.issue.resolve", issueRef(i));
  return {
    ...issueItem(db, i, today),
    description: i.description,
    resolution: i.resolution,
    resolvedBy: name(db, i.resolved_by),
    createdAt: i.created_at,
    teamId: i.team_id,
    teamName: teamName(db, i.team_id)!,
    priority: priority && authorize(ctx, "execution.priority.read", { ownerUserIds: [priority.owner_user_id, priority.created_by], teamId: priority.team_id, departmentId: priority.department_id }) ? { id: priority.id, title: priority.title } : null,
    taskList: db.tasks
      .filter((t) => t.issue_id === i.id)
      .filter((t) => authorize(ctx, "execution.task.read", taskRef(t)))
      .map((t) => ({ id: t.id, title: t.title, status: t.status, assignee: name(db, t.assignee_user_id)!, dueOn: t.due_on })),
    ranksTaken: db.issues.filter((x) => x.team_id === i.team_id && x.status === "open" && x.rank !== null && x.id !== i.id).map((x) => ({ rank: x.rank!, title: x.title })),
    can: { resolve: canResolve && i.status === "open", reopen: canResolve && i.status !== "open", createTask: can(ctx, "execution.task.create") },
    moveTeams: db.teams
      .filter((t) => t.organization_id === ctx.organizationId && t.archived_at === null)
      .filter((t) => authorize(ctx, "execution.issue.resolve", { teamId: t.id }))
      .map((t) => ({ value: t.id, label: t.name })),
    assignees: activeMembers(db, ctx.organizationId, now).filter((m) => userInScope(db, ctx, "execution.task.create", m.value)),
    today,
  };
}

/** Opções do formulário de nova issue. `priorityId` vem da oferta de RN-EXE-024. */
export function issueFormOptions(db: Db, ctx: AuthzContext, opts: { teamId?: string; priorityId?: string } = {}, now = new Date()) {
  const teams = issueTeams(db, ctx).filter((t) => authorize(ctx, "execution.issue.create", { teamId: t.id, ownerUserIds: [ctx.userId] }));
  const p = opts.priorityId ? db.priorities.find((x) => x.id === opts.priorityId && x.organization_id === ctx.organizationId) : null;
  const priority = p && authorize(ctx, "execution.priority.read", { ownerUserIds: [p.owner_user_id, p.created_by], teamId: p.team_id, departmentId: p.department_id }) ? p : null;
  return {
    canCreate: can(ctx, "execution.issue.create") && teams.length > 0,
    teams: teams.map((t) => ({ value: t.id, label: t.name })),
    defaultTeam: (opts.teamId && teams.some((t) => t.id === opts.teamId) ? opts.teamId : null) ?? (priority?.team_id && teams.some((t) => t.id === priority.team_id) ? priority.team_id : null) ?? teams[0]?.id ?? "",
    owners: activeMembers(db, ctx.organizationId, now),
    priority: priority ? { id: priority.id, title: priority.title } : null,
  };
}

/** RN-EXE-033: issues semanais abertas há mais de 30 dias, para o início do planejamento trimestral. */
export function oldWeeklyIssues(db: Db, ctx: AuthzContext, now = new Date()) {
  const { today } = orgToday(db, ctx.organizationId, now);
  return db.issues
    .filter((i) => i.organization_id === ctx.organizationId && i.status === "open" && i.horizon === "weekly")
    .filter((i) => authorize(ctx, "execution.issue.read", issueRef(i)))
    .map((i) => ({ ...issueItem(db, i, today), teamName: teamName(db, i.team_id)!, teamId: i.team_id, canMove: authorize(ctx, "execution.issue.resolve", issueRef(i)) }))
    .filter((i) => i.old)
    .sort((a, b) => b.ageDays - a.ageDays);
}

/* ---------- Tarefas ---------- */

type Bucket = "overdue" | "today" | "week" | "later";

function taskItem(db: Db, t: TaskRow, today: string) {
  const open = OPEN_TASK.includes(t.status);
  const blockers = db.task_dependencies
    .filter((d) => d.task_id === t.id)
    .map((d) => db.tasks.find((x) => x.id === d.depends_on_task_id))
    .filter((x): x is TaskRow => Boolean(x) && OPEN_TASK.includes(x!.status));
  const origin =
    t.issue_id ? db.issues.find((i) => i.id === t.issue_id)?.title : t.priority_id ? db.priorities.find((p) => p.id === t.priority_id)?.title : null;
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueOn: t.due_on,
    originType: t.origin_type,
    originTitle: origin ?? null,
    assignee: name(db, t.assignee_user_id)!,
    teamName: teamName(db, t.team_id),
    // RN-EXE-052: “vencida” é calculado, nunca gravado.
    overdue: open && t.due_on < today,
    blockedBy: blockers.map((b) => ({ id: b.id, title: b.title })),
    completedAt: t.completed_at,
  };
}

/** Tela 7, Minhas tarefas (HU-EXE-12): por prazo (vencidas, hoje, semana, depois), com filtro por origem. */
export function myTasks(db: Db, ctx: AuthzContext, opts: { origin?: TaskOrigin } = {}, now = new Date()) {
  const { org, today } = orgToday(db, ctx.organizationId, now);
  const weekEnd = weekOf(today, org.week_starts_on).ends_on;
  const mine = db.tasks.filter((t) => t.organization_id === ctx.organizationId && t.assignee_user_id === ctx.userId);
  const filtered = mine.filter((t) => !opts.origin || t.origin_type === opts.origin);
  const bucketOf = (t: TaskRow): Bucket => (t.due_on < today ? "overdue" : t.due_on === today ? "today" : t.due_on <= weekEnd ? "week" : "later");
  const order: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
  const open = filtered
    .filter((t) => OPEN_TASK.includes(t.status))
    .sort((a, b) => a.due_on.localeCompare(b.due_on) || order[a.priority] - order[b.priority]);
  const buckets: Record<Bucket, ReturnType<typeof taskItem>[]> = { overdue: [], today: [], week: [], later: [] };
  for (const t of open) buckets[bucketOf(t)].push(taskItem(db, t, today));
  const since = addDays(today, -7);
  return {
    buckets,
    total: open.length,
    done: filtered
      .filter((t) => t.status === "done" && (t.completed_at ?? "").slice(0, 10) >= since)
      .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""))
      .map((t) => taskItem(db, t, today)),
    origins: [...new Set(mine.map((t) => t.origin_type))],
    canCreate: can(ctx, "execution.task.create"),
    weekEnd,
  };
}

/** Detalhe da tarefa. null fora da organização ou do escopo de leitura (404). */
export function taskDetail(db: Db, ctx: AuthzContext, taskId: string, now = new Date()) {
  const t = db.tasks.find((x) => x.id === taskId && x.organization_id === ctx.organizationId);
  if (!t || !authorize(ctx, "execution.task.read", taskRef(t))) return null;
  const { today } = orgToday(db, ctx.organizationId, now);
  const canMove = t.assignee_user_id === ctx.userId || authorize(ctx, "execution.task.update", taskRef(t));
  const canManage = t.created_by === ctx.userId || authorize(ctx, "execution.task.update", taskRef(t));
  const open = OPEN_TASK.includes(t.status);
  const deps = db.task_dependencies
    .filter((d) => d.task_id === t.id)
    .map((d) => db.tasks.find((x) => x.id === d.depends_on_task_id)!)
    .map((x) => ({ id: x.id, title: x.title, status: x.status, visible: authorize(ctx, "execution.task.read", taskRef(x)) }));
  const dependents = db.task_dependencies
    .filter((d) => d.depends_on_task_id === t.id)
    .map((d) => db.tasks.find((x) => x.id === d.task_id)!)
    .filter((x) => authorize(ctx, "execution.task.read", taskRef(x)))
    .map((x) => ({ id: x.id, title: x.title, status: x.status }));
  const issue = t.issue_id ? db.issues.find((i) => i.id === t.issue_id) : null;
  const priority = t.priority_id ? db.priorities.find((p) => p.id === t.priority_id) : null;
  return {
    ...taskItem(db, t, today),
    description: t.description,
    completionCriteria: t.completion_criteria,
    createdBy: name(db, t.created_by)!,
    completedBy: name(db, t.completed_by),
    canceledReason: t.canceled_reason,
    createdAt: t.created_at,
    issue: issue && authorize(ctx, "execution.issue.read", issueRef(issue)) ? { id: issue.id, title: issue.title } : null,
    linkedPriority: priority ? { id: priority.id, title: priority.title } : null,
    dependencies: deps,
    dependents,
    moves: canMove && open ? TASK_MOVES[t.status] : [],
    can: { cancel: canManage && open, reopen: (canManage || t.assignee_user_id === ctx.userId) && !open, editDependencies: canMove && open },
    dependencyOptions: canMove && open
      ? db.tasks
          .filter((x) => x.organization_id === ctx.organizationId && x.id !== t.id && OPEN_TASK.includes(x.status))
          .filter((x) => x.assignee_user_id === t.assignee_user_id || (t.team_id !== null && x.team_id === t.team_id))
          .filter((x) => !deps.some((d) => d.id === x.id))
          .filter((x) => authorize(ctx, "execution.task.read", taskRef(x)))
          .map((x) => ({ value: x.id, label: `${x.title} (${name(db, x.assignee_user_id)})` }))
      : [],
  };
}

/** Opções do formulário de tarefa (RN-EXE-050: só responsáveis no escopo de criação). */
export function taskFormOptions(db: Db, ctx: AuthzContext, opts: { issueId?: string; priorityId?: string } = {}, now = new Date()) {
  const { today } = orgToday(db, ctx.organizationId, now);
  const issue = opts.issueId ? db.issues.find((i) => i.id === opts.issueId && i.organization_id === ctx.organizationId) : null;
  const priority = opts.priorityId ? db.priorities.find((p) => p.id === opts.priorityId && p.organization_id === ctx.organizationId) : null;
  return {
    canCreate: can(ctx, "execution.task.create"),
    assignees: activeMembers(db, ctx.organizationId, now).filter((m) => userInScope(db, ctx, "execution.task.create", m.value)),
    teams: db.teams
      .filter((t) => t.organization_id === ctx.organizationId && t.archived_at === null)
      .filter((t) => authorize(ctx, "execution.task.create", { teamId: t.id }))
      .map((t) => ({ value: t.id, label: t.name })),
    issue: issue && authorize(ctx, "execution.issue.read", issueRef(issue)) ? { id: issue.id, title: issue.title, teamId: issue.team_id } : null,
    priority: priority ? { id: priority.id, title: priority.title, teamId: priority.team_id } : null,
    today,
  };
}

/**
 * RN-EXE-053: tarefas abertas que vencem amanhã, com o responsável a avisar (`task.due_soon`).
 * O agendamento (9h no fuso da organização) é do worker (ADR-011); esta função é a regra.
 */
export function tasksDueSoon(db: Db, organizationId: string, now = new Date()) {
  const { today } = orgToday(db, organizationId, now);
  const tomorrow = addDays(today, 1);
  return db.tasks
    .filter((t) => t.organization_id === organizationId && OPEN_TASK.includes(t.status) && t.due_on === tomorrow)
    .map((t) => ({ taskId: t.id, recipientUserId: t.assignee_user_id, dueOn: t.due_on }));
}
