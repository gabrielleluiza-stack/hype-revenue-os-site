import type { z } from "zod";

import { appendAudit } from "@/core/audit";
import { can, type AuthzContext, type PermissionKey } from "@/core/authorization";
import { appendEvent } from "@/core/events";

import type { AuditLogRow, OutboxEventRow } from "@/demo/schema";

/** Resultado de um comando, pronto para a tela. */
export type CommandResult<T = { id: string }> =
  | ({ ok: true } & T)
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Tabelas que todo comando grava junto com a mudança. */
export type CommandTx = { audit_log: AuditLogRow[]; outbox_events: OutboxEventRow[] };

/** Falha de regra de negócio, com mensagem para a pessoa. Interrompe a escrita inteira. */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  throw new DomainError("Confira os campos destacados.", fieldErrors);
}

export function requirePermission(ctx: AuthzContext, permission: PermissionKey) {
  if (!can(ctx, permission)) throw new DomainError("Seu papel não permite esta ação.");
}

/** Executa o comando e transforma DomainError em resultado para a tela. Outros erros sobem. */
export function run<T extends object>(fn: () => T): CommandResult<T> {
  try {
    return { ok: true, ...fn() };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    throw error;
  }
}

/** Grava auditoria e evento junto com a mudança (mesma transação, ADR-003). */
export function record(
  tx: CommandTx,
  ctx: AuthzContext,
  change: {
    action: "insert" | "update" | "delete";
    table: string;
    id: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    event: string;
    aggregate: string;
    payload: Record<string, unknown>;
  },
  now: Date,
) {
  appendAudit(tx, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    action: change.action,
    tableName: change.table,
    recordId: change.id,
    before: change.before,
    after: change.after,
    now,
  });
  appendEvent(tx, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    eventType: change.event,
    aggregateType: change.aggregate,
    aggregateId: change.id,
    payload: change.payload,
    now,
  });
}

export const optionalId = (v: unknown) => (v === "" || v === null ? undefined : v);
