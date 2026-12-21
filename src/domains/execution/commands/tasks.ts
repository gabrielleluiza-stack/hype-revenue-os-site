import { z } from "zod";

import { DomainError, optionalId, parseInput, record, requirePermission } from "@/core/commands";
import { activeMembership, authorize, type AuthzContext } from "@/core/authorization";
import { addDays, localDate } from "@/core/calendar";
import type { TaskOrigin, TaskRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { taskRef, userInScope } from "../queries/work-shared";
import { MEETING_TASK_DEFAULT_DAYS, OPEN_TASK, TASK_MOVES, type ExecutionTables } from "../types";
import { loadLiveMeeting } from "./meeting-shared";

const date = z.string("Escolha o prazo.").regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");
const invalid = (fields: Record<string, string>) => new DomainError("Confira os campos destacados.", fields);

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, "Use de 3 a 200 caracteres.").max(200, "Use de 3 a 200 caracteres."),
  description: z.preprocess(optionalId, z.string().trim().max(4000, "Até 4.000 caracteres.").optional()),
  assignee_user_id: z.uuid("Escolha o responsável."),
  due_on: date,
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  team_id: z.preprocess(optionalId, z.uuid().optional()),
  completion_criteria: z.preprocess(optionalId, z.string().trim().max(1000, "Até 1.000 caracteres.").optional()),
  issue_id: z.preprocess(optionalId, z.uuid().optional()),
  priority_id: z.preprocess(optionalId, z.uuid().optional()),
  /** RN-EXE-043: criada na reunião (com a issue em discussão, quando houver). */
  meeting_id: z.preprocess(optionalId, z.uuid().optional()),
});

type TaskInput = z.infer<typeof createTaskSchema>;

/**
 * Cria a linha da tarefa com as regras comuns a toda origem (ADR-007). Usada pela tela de tarefas e pela
 * resolução de issues (RN-EXE-032). RN-EXE-050: responsável no escopo de criação; RN-EXE-052: prazo não passado;
 * RN-EXE-053: notifica a atribuição, exceto para si mesmo.
 */
export function createTaskRow(
  tx: ExecutionTables,
  ctx: AuthzContext,
  v: TaskInput,
  origin: { type: TaskOrigin; ref: string | null; meetingId?: string },
  now: Date,
  fieldPrefix = "",
): TaskRow {
  const org = ctx.organizationId;
  const f = (k: string) => `${fieldPrefix}${k}`;
  const orgRow = tx.organizations.find((o) => o.id === org)!;
  const today = localDate(now, orgRow.timezone);
  if (v.due_on < today) throw invalid({ [f("due_on")]: "O prazo não pode estar no passado (RN-EXE-052)." });
  if (!activeMembership(tx, org, v.assignee_user_id, now)) throw invalid({ [f("assignee_user_id")]: "O responsável precisa ser membro ativo da organização." });
  if (!userInScope(tx, ctx, "execution.task.create", v.assignee_user_id))
    throw invalid({ [f("assignee_user_id")]: "Esta pessoa está fora do seu escopo para receber tarefas (RN-EXE-050)." });
  if (v.team_id) {
    if (!tx.teams.some((t) => t.id === v.team_id && t.organization_id === org)) throw invalid({ [f("team_id")]: "Equipe não encontrada." });
    if (!authorize(ctx, "execution.task.create", { teamId: v.team_id, ownerUserIds: [v.assignee_user_id] })) throw invalid({ [f("team_id")]: "Seu papel não cria tarefas nesta equipe." });
  }
  if (v.issue_id && v.priority_id) throw invalid({ [f("issue_id")]: "Vincule a uma issue ou a uma prioridade, não às duas." });
  if (v.issue_id && !tx.issues.some((i) => i.id === v.issue_id && i.organization_id === org)) throw invalid({ [f("issue_id")]: "Issue não encontrada." });
  if (v.priority_id && !tx.priorities.some((p) => p.id === v.priority_id && p.organization_id === org)) throw invalid({ [f("priority_id")]: "Prioridade não encontrada." });

  const stamp = now.toISOString();
  const row: TaskRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    title: v.title,
    description: v.description ?? null,
    assignee_user_id: v.assignee_user_id,
    created_by: ctx.userId,
    team_id: v.team_id ?? null,
    due_on: v.due_on,
    priority: v.priority,
    status: "open",
    completion_criteria: v.completion_criteria ?? null,
    origin_type: origin.type,
    origin_ref: origin.ref,
    meeting_id: origin.meetingId ?? null,
    priority_id: v.priority_id ?? null,
    issue_id: v.issue_id ?? null,
    goal_id: null,
    completed_at: null,
    completed_by: null,
    canceled_reason: null,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.tasks.push(row);
  record(tx, ctx, { action: "insert", table: "tasks", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.taskAssigned, aggregate: "tasks", payload: { task_id: row.id, assignee_user_id: row.assignee_user_id, origin_type: row.origin_type } }, now);
  // RN-EXE-053: no Supabase, o worker cria a notificação ao consumir o evento; aqui, na mesma escrita.
  if (row.assignee_user_id !== ctx.userId) {
    const author = tx.profiles.find((p) => p.id === ctx.userId)?.full_name ?? "Alguém";
    tx.notifications.push({
      id: crypto.randomUUID(),
      organization_id: org,
      recipient_user_id: row.assignee_user_id,
      type: "task.assigned",
      title: `${author} atribuiu uma tarefa a você`,
      body: row.title,
      link_path: `/app/${orgRow.slug}/tarefas/${row.id}`,
      entity_type: "tasks",
      entity_id: row.id,
      read_at: null,
      email_sent_at: null,
      created_at: stamp,
    });
  }
  return row;
}

/** HU-EXE-12. Cria uma tarefa avulsa ou ligada a uma issue ou prioridade. */
export function createTask(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.task.create");
  const raw = (input ?? {}) as Record<string, unknown>;
  // RN-EXE-043: na reunião, o prazo em branco vira hoje + 7 dias.
  const withDefault =
    raw.meeting_id && !raw.due_on
      ? { ...raw, due_on: addDays(localDate(now, tx.organizations.find((o) => o.id === ctx.organizationId)!.timezone), MEETING_TASK_DEFAULT_DAYS) }
      : raw;
  const v = parseInput(createTaskSchema, withDefault);
  if (v.meeting_id) {
    const m = loadLiveMeeting(tx, ctx, v.meeting_id);
    if (v.issue_id && tx.issues.find((i) => i.id === v.issue_id)?.team_id !== m.team_id) throw invalid({ issue_id: "Esta issue é de outra equipe." });
    const row = createTaskRow(tx, ctx, { ...v, team_id: v.team_id ?? m.team_id }, { type: "meeting", ref: m.id, meetingId: m.id }, now);
    return { id: row.id };
  }
  const origin: TaskOrigin = v.issue_id ? "issue" : v.priority_id ? "priority" : "manual";
  const row = createTaskRow(tx, ctx, v, { type: origin, ref: v.issue_id ?? v.priority_id ?? null }, now);
  return { id: row.id };
}

function loadTask(tx: ExecutionTables, ctx: AuthzContext, id: string) {
  const t = tx.tasks.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  // Fora da organização ou do escopo de leitura: a mesma resposta (ADR-004).
  if (!t || !authorize(ctx, "execution.task.read", taskRef(t))) throw new DomainError("Tarefa não encontrada.");
  return t;
}

/** Quem move o status: o responsável ou quem tem execution.task.update sobre a tarefa (spec E2, seção 5). */
const canMove = (ctx: AuthzContext, t: TaskRow) => t.assignee_user_id === ctx.userId || authorize(ctx, "execution.task.update", taskRef(t));
/** Quem cancela ou reabre: o criador ou quem tem execution.task.update. */
const canManage = (ctx: AuthzContext, t: TaskRow) => t.created_by === ctx.userId || authorize(ctx, "execution.task.update", taskRef(t));

/** RN-EXE-051: dependências ainda abertas que impedem a conclusão. */
export function openBlockers(tx: Readonly<ExecutionTables>, taskId: string) {
  return tx.task_dependencies
    .filter((d) => d.task_id === taskId)
    .map((d) => tx.tasks.find((t) => t.id === d.depends_on_task_id))
    .filter((t): t is TaskRow => Boolean(t) && OPEN_TASK.includes(t!.status));
}

export const statusSchema = z.object({ task_id: z.uuid(), status: z.enum(["open", "in_progress", "blocked", "done"], "Escolha o status.") });

/** HU-EXE-12. Move a tarefa pela máquina de estados; concluir respeita as dependências (RN-EXE-051). */
export function changeTaskStatus(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(statusSchema, input);
  const t = loadTask(tx, ctx, v.task_id);
  if (!canMove(ctx, t)) throw new DomainError("Só o responsável ou quem gerencia a tarefa muda o status.");
  if (t.status === v.status) return { id: t.id };
  if (!TASK_MOVES[t.status].includes(v.status)) throw new DomainError(`invalid_transition: de ${t.status} para ${v.status}.`);
  if (v.status === "done") {
    const blockers = openBlockers(tx, t.id);
    if (blockers.length) throw new DomainError(`A tarefa depende de outra ainda aberta: ${blockers.map((b) => `“${b.title}”`).join(", ")} (RN-EXE-051).`);
  }
  const before = { ...t };
  const stamp = now.toISOString();
  t.status = v.status;
  if (v.status === "done") {
    t.completed_at = stamp;
    t.completed_by = ctx.userId;
  }
  t.updated_at = stamp;
  record(tx, ctx, { action: "update", table: "tasks", id: t.id, before, after: { ...t }, event: v.status === "done" ? EXECUTION_EVENTS.taskCompleted : EXECUTION_EVENTS.taskUpdated, aggregate: "tasks", payload: { task_id: t.id, from: before.status, to: t.status } }, now);
  return { id: t.id };
}

export const cancelSchema = z.object({
  task_id: z.uuid(),
  canceled_reason: z.string("Explique o motivo.").trim().min(3, "Explique o motivo em pelo menos 3 caracteres.").max(1000, "Até 1.000 caracteres."),
});

/** Cancela uma tarefa aberta: criador ou execution.task.update, com motivo obrigatório. */
export function cancelTask(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(cancelSchema, input);
  const t = loadTask(tx, ctx, v.task_id);
  if (!canManage(ctx, t)) throw new DomainError("Só quem criou a tarefa ou quem a gerencia pode cancelar.");
  if (!OPEN_TASK.includes(t.status)) throw new DomainError("invalid_transition: a tarefa já está encerrada.");
  const before = { ...t };
  t.status = "canceled";
  t.canceled_reason = v.canceled_reason;
  t.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "tasks", id: t.id, before, after: { ...t }, event: EXECUTION_EVENTS.taskUpdated, aggregate: "tasks", payload: { task_id: t.id, from: before.status, to: "canceled" } }, now);
  return { id: t.id };
}

/** HU-EXE-12. Reabre uma tarefa concluída ou cancelada: limpa completed_* e o motivo; a auditoria guarda o antes. */
export function reopenTask(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ task_id: z.uuid() }), input);
  const t = loadTask(tx, ctx, v.task_id);
  if (!canManage(ctx, t) && t.assignee_user_id !== ctx.userId) throw new DomainError("Seu papel não reabre esta tarefa.");
  if (OPEN_TASK.includes(t.status)) throw new DomainError("invalid_transition: a tarefa já está aberta.");
  const before = { ...t };
  t.status = "open";
  t.completed_at = null;
  t.completed_by = null;
  t.canceled_reason = null;
  t.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "tasks", id: t.id, before, after: { ...t }, event: EXECUTION_EVENTS.taskUpdated, aggregate: "tasks", payload: { task_id: t.id, from: before.status, to: "open", reopened: true } }, now);
  return { id: t.id };
}

export const dependencySchema = z.object({ task_id: z.uuid(), depends_on_task_id: z.uuid("Escolha a tarefa.") });

/** Liga uma dependência (dicionário E2: sem ciclos, mesma organização). */
export function addDependency(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(dependencySchema, input);
  const t = loadTask(tx, ctx, v.task_id);
  if (!canMove(ctx, t)) throw new DomainError("Seu papel não altera esta tarefa.");
  const dep = tx.tasks.find((x) => x.id === v.depends_on_task_id && x.organization_id === ctx.organizationId);
  if (!dep || !authorize(ctx, "execution.task.read", taskRef(dep))) throw invalid({ depends_on_task_id: "Tarefa não encontrada." });
  if (dep.id === t.id) throw invalid({ depends_on_task_id: "Uma tarefa não depende dela mesma." });
  if (tx.task_dependencies.some((d) => d.task_id === t.id && d.depends_on_task_id === dep.id)) throw invalid({ depends_on_task_id: "Esta dependência já existe." });
  // Ciclo: se `dep` já depende (direta ou indiretamente) de `t`, a nova ligação fecharia um laço.
  const reaches = (from: string, target: string, seen = new Set<string>()): boolean => {
    if (from === target) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    return tx.task_dependencies.filter((d) => d.task_id === from).some((d) => reaches(d.depends_on_task_id, target, seen));
  };
  if (reaches(dep.id, t.id)) throw invalid({ depends_on_task_id: "Esta ligação criaria um ciclo de dependências." });
  const row = { organization_id: t.organization_id, task_id: t.id, depends_on_task_id: dep.id };
  tx.task_dependencies.push(row);
  record(tx, ctx, { action: "insert", table: "task_dependencies", id: t.id, before: null, after: row, event: EXECUTION_EVENTS.taskUpdated, aggregate: "tasks", payload: { task_id: t.id, depends_on_task_id: dep.id } }, now);
  return { id: t.id };
}

export function removeDependency(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(dependencySchema, input);
  const t = loadTask(tx, ctx, v.task_id);
  if (!canMove(ctx, t)) throw new DomainError("Seu papel não altera esta tarefa.");
  const i = tx.task_dependencies.findIndex((d) => d.task_id === t.id && d.depends_on_task_id === v.depends_on_task_id);
  if (i < 0) throw new DomainError("Dependência não encontrada.");
  const [row] = tx.task_dependencies.splice(i, 1);
  record(tx, ctx, { action: "delete", table: "task_dependencies", id: t.id, before: row, after: null, event: EXECUTION_EVENTS.taskUpdated, aggregate: "tasks", payload: { task_id: t.id, removed_dependency: v.depends_on_task_id } }, now);
  return { id: t.id };
}
