import { z } from "zod";

import { DomainError, optionalId, parseInput, record, requirePermission } from "@/core/commands";
import { activeMembership, authorize, type AuthzContext, type ResourceRef } from "@/core/authorization";
import type { GoalRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { priorityRef } from "../queries/priorities";
import { MAX_GOAL_DEPTH, type ExecutionTables } from "../types";

type Db = Readonly<ExecutionTables>;

const invalid = (fields: Record<string, string>) => new DomainError("Confira os campos destacados.", fields);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");

export const goalRef = (g: Pick<GoalRow, "owner_user_id" | "team_id" | "department_id">): ResourceRef => ({
  ownerUserIds: [g.owner_user_id],
  teamId: g.team_id,
  departmentId: g.department_id,
});

/** Ancestrais de um objetivo (do pai para cima). */
function ancestors(db: Db, parentId: string | null): GoalRow[] {
  const out: GoalRow[] = [];
  let cur = parentId ? db.goals.find((g) => g.id === parentId) : undefined;
  while (cur && out.length <= MAX_GOAL_DEPTH + 1) {
    out.push(cur);
    cur = cur.parent_goal_id ? db.goals.find((g) => g.id === cur!.parent_goal_id) : undefined;
  }
  return out;
}

/** Altura da subárvore abaixo de um objetivo (0 = sem filhos). */
function subtreeHeight(db: Db, id: string, guard = 0): number {
  if (guard > MAX_GOAL_DEPTH + 1) return guard;
  const kids = db.goals.filter((g) => g.parent_goal_id === id);
  return kids.length ? 1 + Math.max(...kids.map((k) => subtreeHeight(db, k.id, guard + 1))) : 0;
}

/**
 * HU-EXE-13: o pai não pode ser o próprio objetivo nem um descendente dele (`goal_cycle`),
 * e a árvore não passa de 5 níveis (dicionário E2).
 */
export function checkParent(db: Db, goalId: string | null, parentId: string | null) {
  if (!parentId) return;
  const chain = ancestors(db, parentId);
  if (goalId && (parentId === goalId || chain.some((g) => g.id === goalId)))
    throw new DomainError("goal_cycle: um objetivo não pode ficar abaixo de si mesmo ou de um objetivo que está abaixo dele.", { parent_goal_id: "Escolha um objetivo que não esteja abaixo deste." });
  const depth = chain.length + 1 + (goalId ? subtreeHeight(db, goalId) : 0);
  if (depth > MAX_GOAL_DEPTH) throw invalid({ parent_goal_id: `A árvore de objetivos vai até ${MAX_GOAL_DEPTH} níveis.` });
}

export const goalSchema = z
  .object({
    goal_id: z.preprocess(optionalId, z.uuid().optional()),
    title: z.string().trim().min(3, "Use de 3 a 160 caracteres.").max(160, "Use de 3 a 160 caracteres."),
    description: z.preprocess(optionalId, z.string().trim().max(4000, "Até 4.000 caracteres.").optional()),
    goal_type: z.enum(["result", "activity", "quality", "strategic"], "Escolha o tipo."),
    parent_goal_id: z.preprocess(optionalId, z.uuid().optional()),
    owner_user_id: z.uuid("Escolha o responsável."),
    unit: z.preprocess(optionalId, z.string().optional()),
    metric_id: z.preprocess(optionalId, z.uuid().optional()),
    starts_on: date,
    ends_on: date,
    success_criteria: z.preprocess(optionalId, z.string().trim().max(2000, "Até 2.000 caracteres.").optional()),
    activate: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()).default(false),
  })
  .superRefine((v, c) => {
    if (v.ends_on < v.starts_on) c.addIssue({ code: "custom", path: ["ends_on"], message: "O fim vem depois do início." });
    if (!v.metric_id && !v.success_criteria) c.addIssue({ code: "custom", path: ["success_criteria"], message: "Sem métrica, descreva como saber que foi atingido." });
  });

/** Unidade do objetivo: "", "d:<id>" (departamento) ou "t:<id>" (equipe). Empresa quando vazio. */
function parseUnit(tx: Db, org: string, unit: string | undefined) {
  if (!unit) return { department_id: null, team_id: null };
  const [kind, id] = unit.split(":");
  if (kind === "t" && tx.teams.some((t) => t.id === id && t.organization_id === org)) return { department_id: null, team_id: id };
  if (kind === "d" && tx.departments.some((d) => d.id === id && d.organization_id === org)) return { department_id: id, team_id: null };
  throw invalid({ unit: "Unidade não encontrada." });
}

/** HU-EXE-13: cria ou edita um objetivo (com métrica ou critério de sucesso) e o posiciona na árvore. */
export function saveGoal(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.goal.manage");
  const v = parseInput(goalSchema, input);
  const org = ctx.organizationId;
  const unit = parseUnit(tx, org, v.unit);
  if (!activeMembership(tx, org, v.owner_user_id, now)) throw invalid({ owner_user_id: "Escolha um membro ativo." });
  const ref = goalRef({ owner_user_id: v.owner_user_id, ...unit });
  if (!authorize(ctx, "execution.goal.manage", ref)) throw invalid({ unit: "Seu papel não cria objetivos nesta unidade ou para este responsável." });
  if (v.metric_id && !tx.metric_definitions.some((m) => m.id === v.metric_id && m.organization_id === org)) throw invalid({ metric_id: "Métrica não encontrada." });
  if (v.parent_goal_id) {
    const parent = tx.goals.find((g) => g.id === v.parent_goal_id && g.organization_id === org);
    if (!parent || !authorize(ctx, "execution.goal.read", goalRef(parent))) throw invalid({ parent_goal_id: "Objetivo pai não encontrado." });
  }
  checkParent(tx, v.goal_id ?? null, v.parent_goal_id ?? null);

  const stamp = now.toISOString();
  const fields = {
    title: v.title,
    description: v.description ?? null,
    goal_type: v.goal_type,
    parent_goal_id: v.parent_goal_id ?? null,
    owner_user_id: v.owner_user_id,
    ...unit,
    metric_id: v.metric_id ?? null,
    starts_on: v.starts_on,
    ends_on: v.ends_on,
    success_criteria: v.success_criteria ?? null,
  };
  if (v.goal_id) {
    const g = tx.goals.find((x) => x.id === v.goal_id && x.organization_id === org);
    if (!g || !authorize(ctx, "execution.goal.manage", goalRef(g))) throw new DomainError("Objetivo não encontrado.");
    if (g.status !== "draft" && g.status !== "active") throw new DomainError("Objetivo encerrado: reabra para editar.");
    const before = { ...g };
    Object.assign(g, fields, { updated_at: stamp });
    record(tx, ctx, { action: "update", table: "goals", id: g.id, before, after: { ...g }, event: EXECUTION_EVENTS.goalUpdated, aggregate: "goals", payload: { goal_id: g.id } }, now);
    return { id: g.id };
  }
  const row: GoalRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    ...fields,
    status: v.activate ? "active" : "draft",
    status_reason: null,
    closed_at: null,
    closed_by: null,
    created_by: ctx.userId,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.goals.push(row);
  record(tx, ctx, { action: "insert", table: "goals", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.goalUpdated, aggregate: "goals", payload: { goal_id: row.id, parent_goal_id: row.parent_goal_id } }, now);
  return { id: row.id };
}

function loadGoal(tx: ExecutionTables, ctx: AuthzContext, id: string) {
  const g = tx.goals.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  if (!g || !authorize(ctx, "execution.goal.read", goalRef(g))) throw new DomainError("Objetivo não encontrado.");
  if (!authorize(ctx, "execution.goal.manage", goalRef(g))) throw new DomainError("Seu papel não altera este objetivo.");
  return g;
}

const statusChange = (tx: ExecutionTables, ctx: AuthzContext, g: GoalRow, before: GoalRow, now: Date) =>
  record(tx, ctx, { action: "update", table: "goals", id: g.id, before, after: { ...g }, event: EXECUTION_EVENTS.goalStatusChanged, aggregate: "goals", payload: { goal_id: g.id, from: before.status, to: g.status } }, now);

/** draft → active: exige métrica ou critério de sucesso (máquina de estados do objetivo). */
export function activateGoal(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.goal.manage");
  const v = parseInput(z.object({ goal_id: z.uuid() }), input);
  const g = loadGoal(tx, ctx, v.goal_id);
  if (g.status !== "draft") throw new DomainError("invalid_transition: só um rascunho é ativado.");
  if (!g.metric_id && !g.success_criteria) throw new DomainError("Para ativar, ligue uma métrica ou escreva o critério de sucesso.");
  const before = { ...g };
  Object.assign(g, { status: "active", updated_at: now.toISOString() });
  statusChange(tx, ctx, g, before, now);
  return { id: g.id };
}

const reason = z.string("Explique o motivo.").trim().min(3, "Explique o motivo em pelo menos 3 caracteres.").max(2000, "Até 2.000 caracteres.");

/** RN-EXE-027: fechar é decisão humana, com `status_reason` (active → achieved, not_achieved ou canceled). */
export function closeGoal(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.goal.manage");
  const v = parseInput(z.object({ goal_id: z.uuid(), status: z.enum(["achieved", "not_achieved", "canceled"], "Escolha como fecha."), status_reason: reason }), input);
  const g = loadGoal(tx, ctx, v.goal_id);
  if (g.status !== "active") throw new DomainError("invalid_transition: só um objetivo ativo é fechado.");
  const before = { ...g };
  const stamp = now.toISOString();
  Object.assign(g, { status: v.status, status_reason: v.status_reason, closed_at: stamp, closed_by: ctx.userId, updated_at: stamp });
  statusChange(tx, ctx, g, before, now);
  return { id: g.id };
}

/** Fechado → active, com motivo (na auditoria e no evento). */
export function reopenGoal(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.goal.manage");
  const v = parseInput(z.object({ goal_id: z.uuid(), reason }), input);
  const g = loadGoal(tx, ctx, v.goal_id);
  if (g.status === "draft" || g.status === "active") throw new DomainError("invalid_transition: o objetivo já está aberto.");
  const before = { ...g };
  Object.assign(g, { status: "active", status_reason: null, closed_at: null, closed_by: null, updated_at: now.toISOString() });
  record(tx, ctx, { action: "update", table: "goals", id: g.id, before, after: { ...g }, event: EXECUTION_EVENTS.goalStatusChanged, aggregate: "goals", payload: { goal_id: g.id, from: before.status, to: "active", reason: v.reason } }, now);
  return { id: g.id };
}

/** Liga (ou desliga) uma prioridade a um objetivo: exige alterar a prioridade e ver o objetivo. */
export function linkPriority(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ goal_id: z.uuid(), priority_id: z.uuid("Escolha a prioridade."), unlink: z.preprocess((x) => x === "1" || x === true, z.boolean()).default(false) }), input);
  const g = tx.goals.find((x) => x.id === v.goal_id && x.organization_id === ctx.organizationId);
  if (!g || !authorize(ctx, "execution.goal.read", goalRef(g))) throw new DomainError("Objetivo não encontrado.");
  const p = tx.priorities.find((x) => x.id === v.priority_id && x.organization_id === ctx.organizationId);
  if (!p || !authorize(ctx, "execution.priority.read", priorityRef(p))) throw invalid({ priority_id: "Prioridade não encontrada." });
  if (!authorize(ctx, "execution.priority.update", priorityRef(p))) throw invalid({ priority_id: "Seu papel não altera esta prioridade." });
  const before = { goal_id: p.goal_id };
  p.goal_id = v.unlink ? (p.goal_id === g.id ? null : p.goal_id) : g.id;
  p.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "priorities", id: p.id, before, after: { goal_id: p.goal_id }, event: EXECUTION_EVENTS.goalUpdated, aggregate: "goals", payload: { goal_id: g.id, priority_id: p.id, linked: !v.unlink } }, now);
  return { id: g.id };
}
