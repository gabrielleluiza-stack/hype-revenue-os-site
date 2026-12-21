import { z } from "zod";

import { DomainError, optionalId, parseInput, record, requirePermission } from "@/core/commands";
import { authorize, activeMembership, type AuthzContext, type PermissionKey } from "@/core/authorization";
import type { PriorityRow, PriorityStatus } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { priorityRef } from "../queries/priorities";
import { CLOSED_PRIORITY, DEFAULT_FOCUS_LIMIT, OPEN_PRIORITY, type ExecutionTables } from "../types";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");
const text = (min: number, max: number) => z.string().trim().min(min, `Use de ${min} a ${max} caracteres.`).max(max, `Use de ${min} a ${max} caracteres.`);

export const createPrioritySchema = z.object({
  cycle_id: z.uuid("Escolha o ciclo."),
  title: text(3, 120),
  description: z.preprocess(optionalId, z.string().trim().max(2000).optional()),
  success_criteria: text(10, 1000),
  owner_user_id: z.uuid("Escolha o responsável."),
  level: z.enum(["company", "department", "team", "individual"], "Escolha o nível."),
  department_id: z.preprocess(optionalId, z.uuid().optional()),
  team_id: z.preprocess(optionalId, z.uuid().optional()),
  due_on: z.preprocess(optionalId, date.optional()),
});

const invalid = (fields: Record<string, string>) => new DomainError("Confira os campos destacados.", fields);

function loadPriority(tx: ExecutionTables, ctx: AuthzContext, id: string, permission: PermissionKey) {
  const p = tx.priorities.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  // Fora da organização ou do escopo: a mesma resposta, sem revelar que existe (ADR-004).
  if (!p) throw new DomainError("Prioridade não encontrada.");
  if (!authorize(ctx, permission, priorityRef(p))) {
    if (!authorize(ctx, "execution.priority.read", priorityRef(p))) throw new DomainError("Prioridade não encontrada.");
    throw new DomainError("Seu papel não permite esta ação nesta prioridade.");
  }
  const cycle = tx.execution_cycles.find((c) => c.id === p.cycle_id)!;
  return { p, cycle };
}

/**
 * HU-EXE-06. Cria uma prioridade trimestral.
 * RN-EXE-020: um responsável, membro ativo. RN-EXE-021: alerta de foco, sem bloquear.
 */
export function createPriority(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; warning?: string } {
  requirePermission(ctx, "execution.priority.create");
  const v = parseInput(createPrioritySchema, input);
  const org = ctx.organizationId;

  const cycle = tx.execution_cycles.find((c) => c.id === v.cycle_id && c.organization_id === org);
  if (!cycle || cycle.status === "closed") throw invalid({ cycle_id: "Escolha um ciclo planejado ou ativo." });

  // Dicionário E2: department exige department_id; team e individual exigem team_id; company, ambos nulos.
  const department_id = v.level === "department" ? (v.department_id ?? null) : null;
  const team_id = v.level === "team" || v.level === "individual" ? (v.team_id ?? null) : null;
  if (v.level === "department" && !department_id) throw invalid({ department_id: "Escolha o departamento." });
  if ((v.level === "team" || v.level === "individual") && !team_id) throw invalid({ team_id: "Escolha a equipe." });
  if (department_id && !tx.departments.some((d) => d.id === department_id && d.organization_id === org))
    throw invalid({ department_id: "Departamento não encontrado." });
  if (team_id && !tx.teams.some((t) => t.id === team_id && t.organization_id === org)) throw invalid({ team_id: "Equipe não encontrada." });

  if (!activeMembership(tx, org, v.owner_user_id, now)) throw invalid({ owner_user_id: "O responsável precisa ser membro ativo da organização." });

  const due_on = v.due_on ?? cycle.ends_on;
  if (due_on > cycle.ends_on) throw invalid({ due_on: "O prazo não pode passar do fim do ciclo." });
  if (due_on < cycle.starts_on) throw invalid({ due_on: "O prazo precisa estar dentro do ciclo." });

  if (!authorize(ctx, "execution.priority.create", { teamId: team_id, departmentId: department_id }))
    throw new DomainError("Seu papel não cria prioridades neste nível ou unidade.");

  // RN-EXE-021: alerta ao criar a 8ª da pessoa no ciclo ou a 8ª da empresa.
  const settings = tx.organizations.find((o) => o.id === org)!.settings as { priority_focus_limit?: number };
  const limit = settings.priority_focus_limit ?? DEFAULT_FOCUS_LIMIT;
  const inCycle = tx.priorities.filter((p) => p.cycle_id === cycle.id && p.status !== "canceled");
  const warnings: string[] = [];
  if (inCycle.filter((p) => p.owner_user_id === v.owner_user_id).length >= limit)
    warnings.push(`Esta pessoa já tem ${limit} ou mais prioridades no ciclo. Foco ajuda a concluir.`);
  if (v.level === "company" && inCycle.filter((p) => p.level === "company").length >= limit)
    warnings.push(`A empresa já tem ${limit} ou mais prioridades no ciclo.`);

  const stamp = now.toISOString();
  const row: PriorityRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    cycle_id: cycle.id,
    title: v.title,
    description: v.description ?? null,
    success_criteria: v.success_criteria,
    owner_user_id: v.owner_user_id,
    level: v.level,
    department_id,
    team_id,
    goal_id: null,
    status: "on_track",
    due_on,
    last_update_at: null,
    closed_at: null,
    closed_by: null,
    close_note: null,
    copied_from_id: null,
    created_by: ctx.userId,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.priorities.push(row);
  record(tx, ctx, { action: "insert", table: "priorities", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.priorityCreated, aggregate: "priorities", payload: { priority_id: row.id, cycle_id: row.cycle_id, owner_user_id: row.owner_user_id, level: row.level } }, now);
  return warnings.length ? { id: row.id, warning: warnings.join(" ") } : { id: row.id };
}

export const updateStatusSchema = z
  .object({
    priority_id: z.uuid(),
    status: z.enum(["on_track", "off_track"], "Escolha o status."),
    note: z.preprocess(optionalId, z.string().trim().max(2000, "Até 2.000 caracteres.").optional()),
  })
  .superRefine((v, c) => {
    // RN-EXE-023: a nota é obrigatória ao mudar para off_track.
    if (v.status === "off_track" && !v.note) c.addIssue({ code: "custom", path: ["note"], message: "Explique o que está fora do rumo." });
  });

/**
 * HU-EXE-07. Atualização semanal: grava priority_updates (imutável) e muda o status se for o caso.
 * RN-EXE-024: ao ir para off_track, devolve a oferta de criar issue (a interface oferece, nada é criado sozinho).
 */
export function updatePriorityStatus(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; offerIssue: boolean } {
  requirePermission(ctx, "execution.priority.update");
  const v = parseInput(updateStatusSchema, input);
  const { p, cycle } = loadPriority(tx, ctx, v.priority_id, "execution.priority.update");
  if (cycle.status === "closed") throw new DomainError("O ciclo desta prioridade está encerrado.");
  if (!OPEN_PRIORITY.includes(p.status)) throw new DomainError("invalid_transition: reabra a prioridade antes de atualizar.");

  const stamp = now.toISOString();
  const before = { ...p };
  tx.priority_updates.push({ id: crypto.randomUUID(), organization_id: p.organization_id, priority_id: p.id, author_user_id: ctx.userId, status: v.status, note: v.note ?? null, created_at: stamp });
  p.status = v.status;
  p.last_update_at = stamp;
  p.updated_at = stamp;
  record(tx, ctx, { action: "update", table: "priorities", id: p.id, before, after: { ...p }, event: EXECUTION_EVENTS.priorityStatusChanged, aggregate: "priorities", payload: { priority_id: p.id, from: before.status, to: p.status } }, now);
  return { id: p.id, offerIssue: before.status !== "off_track" && p.status === "off_track" };
}

export const closePrioritySchema = z.object({
  priority_id: z.uuid(),
  status: z.enum(["done", "not_done", "canceled"], "Escolha como encerrar."),
  close_note: text(3, 2000),
});

/** RN-EXE-025 e máquina de estados: fechar exige close_note (motivo, no caso de cancelamento). */
export function closePriority(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.priority.close");
  const v = parseInput(closePrioritySchema, input);
  const { p, cycle } = loadPriority(tx, ctx, v.priority_id, "execution.priority.close");
  if (cycle.status === "closed") throw new DomainError("O ciclo desta prioridade está encerrado.");
  if (!OPEN_PRIORITY.includes(p.status)) throw new DomainError("invalid_transition: a prioridade já está encerrada.");
  const stamp = now.toISOString();
  const before = { ...p };
  Object.assign(p, { status: v.status as PriorityStatus, close_note: v.close_note, closed_at: stamp, closed_by: ctx.userId, last_update_at: stamp, updated_at: stamp });
  tx.priority_updates.push({ id: crypto.randomUUID(), organization_id: p.organization_id, priority_id: p.id, author_user_id: ctx.userId, status: p.status, note: v.close_note, created_at: stamp });
  record(tx, ctx, { action: "update", table: "priorities", id: p.id, before, after: { ...p }, event: EXECUTION_EVENTS.priorityClosed, aggregate: "priorities", payload: { priority_id: p.id, status: p.status } }, now);
  return { id: p.id };
}

export const reopenPrioritySchema = z.object({ priority_id: z.uuid(), reason: text(3, 2000) });

/** RN-EXE-025: reabrir exige execution.priority.close, motivo e ciclo não encerrado. */
export function reopenPriority(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.priority.close");
  const v = parseInput(reopenPrioritySchema, input);
  const { p, cycle } = loadPriority(tx, ctx, v.priority_id, "execution.priority.close");
  if (!CLOSED_PRIORITY.includes(p.status)) throw new DomainError("invalid_transition: a prioridade está aberta.");
  if (cycle.status === "closed") throw new DomainError("O ciclo está encerrado: a prioridade não pode ser reaberta.");
  const stamp = now.toISOString();
  const before = { ...p };
  Object.assign(p, { status: "on_track" as PriorityStatus, close_note: null, closed_at: null, closed_by: null, last_update_at: stamp, updated_at: stamp });
  tx.priority_updates.push({ id: crypto.randomUUID(), organization_id: p.organization_id, priority_id: p.id, author_user_id: ctx.userId, status: "on_track", note: `Reaberta: ${v.reason}`, created_at: stamp });
  record(tx, ctx, { action: "update", table: "priorities", id: p.id, before, after: { ...p }, event: EXECUTION_EVENTS.priorityStatusChanged, aggregate: "priorities", payload: { priority_id: p.id, from: before.status, to: "on_track" } }, now);
  return { id: p.id };
}

export const milestoneSchema = z.object({ priority_id: z.uuid(), title: text(3, 120), due_on: date });

export function addMilestone(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.priority.update");
  const v = parseInput(milestoneSchema, input);
  const { p, cycle } = loadPriority(tx, ctx, v.priority_id, "execution.priority.update");
  if (!OPEN_PRIORITY.includes(p.status) || cycle.status === "closed") throw new DomainError("A prioridade está encerrada.");
  if (v.due_on < cycle.starts_on || v.due_on > cycle.ends_on) throw invalid({ due_on: "O marco precisa estar dentro do ciclo." });
  const stamp = now.toISOString();
  const position = tx.priority_milestones.filter((m) => m.priority_id === p.id).length + 1;
  const row = { id: crypto.randomUUID(), organization_id: p.organization_id, priority_id: p.id, title: v.title, due_on: v.due_on, done_at: null, done_by: null, position, created_at: stamp, updated_at: stamp };
  tx.priority_milestones.push(row);
  record(tx, ctx, { action: "insert", table: "priority_milestones", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.priorityStatusChanged, aggregate: "priorities", payload: { priority_id: p.id, milestone_id: row.id } }, now);
  return { id: row.id };
}

export function toggleMilestone(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.priority.update");
  const v = parseInput(z.object({ milestone_id: z.uuid() }), input);
  const m = tx.priority_milestones.find((x) => x.id === v.milestone_id && x.organization_id === ctx.organizationId);
  if (!m) throw new DomainError("Marco não encontrado.");
  const { p, cycle } = loadPriority(tx, ctx, m.priority_id, "execution.priority.update");
  if (!OPEN_PRIORITY.includes(p.status) || cycle.status === "closed") throw new DomainError("A prioridade está encerrada.");
  const before = { ...m };
  const stamp = now.toISOString();
  m.done_at = m.done_at ? null : stamp;
  m.done_by = m.done_at ? ctx.userId : null;
  m.updated_at = stamp;
  record(tx, ctx, { action: "update", table: "priority_milestones", id: m.id, before, after: { ...m }, event: EXECUTION_EVENTS.priorityStatusChanged, aggregate: "priorities", payload: { priority_id: p.id, milestone_id: m.id, done: Boolean(m.done_at) } }, now);
  return { id: m.id };
}

