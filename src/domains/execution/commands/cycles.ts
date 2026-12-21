import { z } from "zod";

import { addDays, cycleName, quarterOf } from "@/core/calendar";
import { DomainError, parseInput, record, requirePermission } from "@/core/commands";
import type { AuthzContext } from "@/core/authorization";
import type { ExecutionCycleRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { OPEN_PRIORITY, type ExecutionTables } from "../types";

/** HU-EXE-02, RN-EXE-001: no máximo um ciclo ativo; ativar exige o anterior encerrado. */
export function activateCycle(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.cycle.manage");
  const v = parseInput(z.object({ cycle_id: z.uuid() }), input);
  const org = ctx.organizationId;
  const cycle = tx.execution_cycles.find((c) => c.id === v.cycle_id && c.organization_id === org);
  if (!cycle) throw new DomainError("Ciclo não encontrado.");
  if (cycle.status !== "planned") throw new DomainError("invalid_transition: só um ciclo planejado pode ser ativado.");
  if (tx.execution_cycles.some((c) => c.organization_id === org && c.status === "active"))
    throw new DomainError("Já existe um ciclo ativo. Encerre-o antes de ativar outro.");
  const before = { ...cycle };
  cycle.status = "active";
  cycle.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "execution_cycles", id: cycle.id, before, after: { ...cycle }, event: EXECUTION_EVENTS.cycleActivated, aggregate: "execution_cycles", payload: { cycle_id: cycle.id } }, now);
  return { id: cycle.id };
}

/** RN-EXE-002: garante o próximo ciclo `planned` (o worker faria isso 21 dias antes do fim). */
export function ensureNextCycle(tx: ExecutionTables, organizationId: string, after: ExecutionCycleRow, now: Date): ExecutionCycleRow {
  const existing = tx.execution_cycles.find((c) => c.organization_id === organizationId && c.starts_on > after.ends_on && c.status !== "closed");
  if (existing) return existing;
  const org = tx.organizations.find((o) => o.id === organizationId)!;
  const q = quarterOf(addDays(after.ends_on, 1), org.fiscal_year_start_month);
  const stamp = now.toISOString();
  const row: ExecutionCycleRow = { id: crypto.randomUUID(), organization_id: organizationId, name: cycleName(q.starts_on, org.fiscal_year_start_month), starts_on: q.starts_on, ends_on: q.ends_on, status: "planned", closed_at: null, closed_by: null, created_at: stamp, updated_at: stamp };
  tx.execution_cycles.push(row);
  return row;
}

export const closeCycleSchema = z.object({ cycle_id: z.uuid(), copy_not_done: z.preprocess((v) => v === "on" || v === true || v === "true", z.boolean()) });

/**
 * HU-EXE-02. RN-EXE-003: encerrar exige todas as prioridades fechadas.
 * RN-EXE-026: opcionalmente copia as `not_done` para o próximo ciclo, com copied_from_id.
 */
export function closeCycle(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; copied: number } {
  requirePermission(ctx, "execution.cycle.manage");
  const v = parseInput(closeCycleSchema, input);
  const org = ctx.organizationId;
  const cycle = tx.execution_cycles.find((c) => c.id === v.cycle_id && c.organization_id === org);
  if (!cycle) throw new DomainError("Ciclo não encontrado.");
  if (cycle.status !== "active") throw new DomainError("invalid_transition: só o ciclo ativo pode ser encerrado.");
  const inCycle = tx.priorities.filter((p) => p.cycle_id === cycle.id);
  const pending = inCycle.filter((p) => OPEN_PRIORITY.includes(p.status));
  if (pending.length)
    throw new DomainError(`Ainda há ${pending.length} prioridade(s) aberta(s): ${pending.map((p) => p.title).join("; ")}. Feche-as antes de encerrar o ciclo.`);

  const stamp = now.toISOString();
  const before = { ...cycle };
  Object.assign(cycle, { status: "closed", closed_at: stamp, closed_by: ctx.userId, updated_at: stamp });

  let copied = 0;
  if (v.copy_not_done) {
    const next = ensureNextCycle(tx, org, cycle, now);
    for (const p of inCycle.filter((x) => x.status === "not_done")) {
      const copy = { ...p, id: crypto.randomUUID(), cycle_id: next.id, status: "on_track" as const, due_on: next.ends_on, last_update_at: null, closed_at: null, closed_by: null, close_note: null, copied_from_id: p.id, created_by: ctx.userId, created_at: stamp, updated_at: stamp };
      tx.priorities.push(copy);
      record(tx, ctx, { action: "insert", table: "priorities", id: copy.id, before: null, after: copy, event: EXECUTION_EVENTS.priorityCreated, aggregate: "priorities", payload: { priority_id: copy.id, cycle_id: next.id, copied_from_id: p.id } }, now);
      copied++;
    }
  } else {
    ensureNextCycle(tx, org, cycle, now);
  }
  record(tx, ctx, { action: "update", table: "execution_cycles", id: cycle.id, before, after: { ...cycle }, event: EXECUTION_EVENTS.cycleClosed, aggregate: "execution_cycles", payload: { cycle_id: cycle.id, copied } }, now);
  return { id: cycle.id, copied };
}
