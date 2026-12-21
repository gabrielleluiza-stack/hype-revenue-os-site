import { z } from "zod";

import { addDays, localDate } from "@/core/calendar";
import { DomainError, optionalId, parseInput, record, requirePermission } from "@/core/commands";
import { activeMembership, authorize, type AuthzContext } from "@/core/authorization";
import type { IssueRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { issueRef } from "../queries/work-shared";
import { MEETING_TASK_DEFAULT_DAYS, RESOLUTION_TASK_SLOTS, type ExecutionTables } from "../types";
import { loadLiveMeeting, recordDiscussion } from "./meeting-shared";
import { createTaskRow, createTaskSchema } from "./tasks";

const invalid = (fields: Record<string, string>) => new DomainError("Confira os campos destacados.", fields);
const reason = z.string("Explique o motivo.").trim().min(3, "Explique o motivo em pelo menos 3 caracteres.").max(2000, "Até 2.000 caracteres.");

export const createIssueSchema = z.object({
  team_id: z.uuid("Escolha a equipe."),
  title: z.string().trim().min(3, "Use de 3 a 200 caracteres.").max(200, "Use de 3 a 200 caracteres."),
  description: z.preprocess(optionalId, z.string().trim().max(4000, "Até 4.000 caracteres.").optional()),
  horizon: z.enum(["weekly", "quarterly"]).default("weekly"),
  owner_user_id: z.preprocess(optionalId, z.uuid().optional()),
  priority_id: z.preprocess(optionalId, z.uuid().optional()),
  /** Registrada durante a reunião (painel lateral da tela 5): origem `meeting`. */
  meeting_id: z.preprocess(optionalId, z.uuid().optional()),
});

/** HU-EXE-08. Registra uma issue na lista de uma equipe (RN-EXE-030). Pode vir de uma prioridade fora do rumo (RN-EXE-024). */
export function createIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.create");
  const v = parseInput(createIssueSchema, input);
  const org = ctx.organizationId;
  if (!tx.teams.some((t) => t.id === v.team_id && t.organization_id === org && t.archived_at === null)) throw invalid({ team_id: "Equipe não encontrada." });
  if (!authorize(ctx, "execution.issue.create", { teamId: v.team_id, ownerUserIds: [ctx.userId] })) throw invalid({ team_id: "Seu papel não registra issues nesta equipe." });
  if (v.owner_user_id && !activeMembership(tx, org, v.owner_user_id, now)) throw invalid({ owner_user_id: "Escolha um membro ativo." });
  if (v.priority_id && !tx.priorities.some((p) => p.id === v.priority_id && p.organization_id === org)) throw invalid({ priority_id: "Prioridade não encontrada." });
  if (v.meeting_id) loadLiveMeeting(tx, ctx, v.meeting_id, v.team_id);

  const stamp = now.toISOString();
  const row: IssueRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    team_id: v.team_id,
    horizon: v.horizon,
    title: v.title,
    description: v.description ?? null,
    raised_by: ctx.userId,
    owner_user_id: v.owner_user_id ?? null,
    source: v.priority_id ? "priority" : v.meeting_id ? "meeting" : "manual",
    priority_id: v.priority_id ?? null,
    metric_id: null,
    goal_id: null,
    rank: null,
    status: "open",
    resolution: null,
    resolved_at: null,
    resolved_by: null,
    resolved_in_meeting_id: null,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.issues.push(row);
  record(tx, ctx, { action: "insert", table: "issues", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.issueCreated, aggregate: "issues", payload: { issue_id: row.id, team_id: row.team_id, horizon: row.horizon } }, now);
  return { id: row.id };
}

function loadIssue(tx: ExecutionTables, ctx: AuthzContext, id: string, opts: { open?: boolean } = {}) {
  const i = tx.issues.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  if (!i || !authorize(ctx, "execution.issue.read", issueRef(i))) throw new DomainError("Issue não encontrada.");
  if (!authorize(ctx, "execution.issue.resolve", issueRef(i))) throw new DomainError("Seu papel não prioriza nem resolve issues desta equipe.");
  // RN-EXE-034: resolvida ou descartada, só leitura até ser reaberta.
  if (opts.open && i.status !== "open") throw new DomainError("Esta issue está encerrada. Reabra para alterar.");
  return i;
}

export const rankSchema = z.object({
  issue_id: z.uuid(),
  rank: z.preprocess(optionalId, z.coerce.number().int().min(1).max(3).optional()),
});

/** HU-EXE-08 e RN-EXE-031: no máximo 3 issues abertas com rank por equipe; a posição ocupada precisa ser liberada antes. */
export function setIssueRank(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.resolve");
  const v = parseInput(rankSchema, input);
  const i = loadIssue(tx, ctx, v.issue_id, { open: true });
  const rank = v.rank ?? null;
  if (rank === i.rank) return { id: i.id };
  if (rank !== null) {
    const taken = tx.issues.find((x) => x.team_id === i.team_id && x.status === "open" && x.rank === rank && x.id !== i.id);
    if (taken)
      throw new DomainError(`A posição ${rank} do top 3 já é de “${taken.title}”. Libere essa posição antes (RN-EXE-031).`, { rank: "Posição ocupada." });
  }
  const before = { ...i };
  i.rank = rank;
  i.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "issues", id: i.id, before, after: { ...i }, event: EXECUTION_EVENTS.issueUpdated, aggregate: "issues", payload: { issue_id: i.id, rank } }, now);
  return { id: i.id };
}

export const resolveSchema = z.object({
  issue_id: z.uuid(),
  /** Resolvida na reunião (HU-EXE-10): tarefas com `meeting_id` e prazo padrão de 7 dias (RN-EXE-043). */
  meeting_id: z.preprocess(optionalId, z.uuid().optional()),
  resolution: z.string("Escreva a resolução.").trim().min(10, "Escreva a resolução em 10 a 2.000 caracteres.").max(2000, "Escreva a resolução em 10 a 2.000 caracteres."),
})
  // Campos das ações: task_<n>_title, task_<n>_assignee_user_id e task_<n>_due_on, n de 1 a RESOLUTION_TASK_SLOTS.
  .catchall(z.preprocess(optionalId, z.string().optional()));

/**
 * Resolve a issue (máquina de estados: `resolution` obrigatória, limpa `rank`).
 * RN-EXE-032: as ações da resolução viram tarefas com `issue_id` e origem `issue`, na mesma escrita.
 */
export function resolveIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; tasks: number } {
  requirePermission(ctx, "execution.issue.resolve");
  const parsedInput = parseInput(resolveSchema, input);
  const v = parsedInput as Record<string, string | undefined>;
  const i = loadIssue(tx, ctx, parsedInput.issue_id, { open: true });
  const meeting = parsedInput.meeting_id ? loadLiveMeeting(tx, ctx, parsedInput.meeting_id, i.team_id) : null;
  const tz = tx.organizations.find((o) => o.id === ctx.organizationId)!.timezone;
  const defaultDue = addDays(localDate(now, tz), MEETING_TASK_DEFAULT_DAYS);

  let tasks = 0;
  for (let n = 1; n <= RESOLUTION_TASK_SLOTS; n++) {
    const prefix = `task_${n}_`;
    const title = v[`${prefix}title`];
    const assignee = v[`${prefix}assignee_user_id`];
    const due = v[`${prefix}due_on`];
    if (!title && !assignee && !due) continue;
    const parsed = createTaskSchema.safeParse({ title, assignee_user_id: assignee, due_on: due ?? (meeting ? defaultDue : undefined), team_id: i.team_id, issue_id: i.id });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw invalid({ [`${prefix}${String(issue.path[0] ?? "title")}`]: issue.message });
    }
    // RN-EXE-032: origem `meeting` quando resolvida em reunião, senão `issue`.
    createTaskRow(tx, ctx, parsed.data, meeting ? { type: "meeting", ref: meeting.id, meetingId: meeting.id } : { type: "issue", ref: i.id }, now, prefix);
    tasks++;
  }

  const before = { ...i };
  const stamp = now.toISOString();
  Object.assign(i, { status: "resolved", resolution: parsedInput.resolution, rank: null, resolved_at: stamp, resolved_by: ctx.userId, resolved_in_meeting_id: meeting?.id ?? null, updated_at: stamp });
  if (meeting) recordDiscussion(tx, meeting, i.id, "resolved", now);
  record(tx, ctx, { action: "update", table: "issues", id: i.id, before, after: { ...i }, event: EXECUTION_EVENTS.issueResolved, aggregate: "issues", payload: { issue_id: i.id, tasks_created: tasks, meeting_id: meeting?.id ?? null } }, now);
  return { id: i.id, tasks };
}

/** Descarta a issue com motivo; limpa `rank`. [Hipótese] o motivo fica em `resolution`, que o dicionário só exige em `resolved`. */
export function dropIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.resolve");
  const v = parseInput(z.object({ issue_id: z.uuid(), reason, meeting_id: z.preprocess(optionalId, z.uuid().optional()) }), input);
  const i = loadIssue(tx, ctx, v.issue_id, { open: true });
  const meeting = v.meeting_id ? loadLiveMeeting(tx, ctx, v.meeting_id, i.team_id) : null;
  if (meeting) recordDiscussion(tx, meeting, i.id, "dropped", now);
  const before = { ...i };
  const stamp = now.toISOString();
  Object.assign(i, { status: "dropped", resolution: v.reason, rank: null, resolved_at: stamp, resolved_by: ctx.userId, updated_at: stamp });
  record(tx, ctx, { action: "update", table: "issues", id: i.id, before, after: { ...i }, event: EXECUTION_EVENTS.issueDropped, aggregate: "issues", payload: { issue_id: i.id } }, now);
  return { id: i.id };
}

/** RN-EXE-034: reabrir é a única mudança numa issue encerrada, e exige motivo (guardado na auditoria e no evento). */
export function reopenIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.resolve");
  const v = parseInput(z.object({ issue_id: z.uuid(), reason }), input);
  const i = loadIssue(tx, ctx, v.issue_id);
  if (i.status === "open") throw new DomainError("invalid_transition: a issue já está aberta.");
  const before = { ...i };
  Object.assign(i, { status: "open", resolution: null, resolved_at: null, resolved_by: null, resolved_in_meeting_id: null, updated_at: now.toISOString() });
  record(tx, ctx, { action: "update", table: "issues", id: i.id, before, after: { ...i }, event: EXECUTION_EVENTS.issueUpdated, aggregate: "issues", payload: { issue_id: i.id, reopened: true, reason: v.reason } }, now);
  return { id: i.id };
}

export const moveSchema = z.object({
  issue_id: z.uuid(),
  team_id: z.uuid("Escolha a equipe."),
  horizon: z.enum(["weekly", "quarterly"], "Escolha a lista."),
});

/**
 * Move a issue de lista (semanal ou trimestral, RN-EXE-033) ou de equipe.
 * RN-EXE-030: mudar de equipe exige execution.issue.resolve nas duas. O rank é da lista de origem e é limpo.
 */
export function moveIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.resolve");
  const v = parseInput(moveSchema, input);
  const i = loadIssue(tx, ctx, v.issue_id, { open: true });
  if (v.team_id === i.team_id && v.horizon === i.horizon) return { id: i.id };
  if (v.team_id !== i.team_id) {
    if (!tx.teams.some((t) => t.id === v.team_id && t.organization_id === ctx.organizationId && t.archived_at === null)) throw invalid({ team_id: "Equipe não encontrada." });
    if (!authorize(ctx, "execution.issue.resolve", { teamId: v.team_id }))
      throw invalid({ team_id: "Para mover, você precisa poder resolver issues nas duas equipes (RN-EXE-030)." });
  }
  const before = { ...i };
  Object.assign(i, { team_id: v.team_id, horizon: v.horizon, rank: null, updated_at: now.toISOString() });
  record(tx, ctx, { action: "update", table: "issues", id: i.id, before, after: { ...i }, event: EXECUTION_EVENTS.issueUpdated, aggregate: "issues", payload: { issue_id: i.id, from_team: before.team_id, to_team: i.team_id, horizon: i.horizon } }, now);
  return { id: i.id };
}
