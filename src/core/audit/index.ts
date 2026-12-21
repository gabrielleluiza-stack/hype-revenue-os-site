import type { AuditLogRow } from "@/demo/schema";

/**
 * Auditoria (audit.audit_log). No Supabase, uma trigger genérica grava cada mudança;
 * no modo demonstração, o comando chama esta função dentro da mesma escrita.
 * Grava só as colunas alteradas, como pede o dicionário.
 */
type Row = Record<string, unknown>;

export function diffColumns(before: Row | null, after: Row | null): string[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys].filter((k) => k !== "updated_at" && JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k]));
}

export function appendAudit(
  tx: { audit_log: AuditLogRow[] },
  input: {
    organizationId: string;
    actorUserId: string;
    action: "insert" | "update" | "delete" | (string & {});
    tableName: string;
    recordId: string;
    before: Row | null;
    after: Row | null;
    now?: Date;
  },
): AuditLogRow {
  const changed = diffColumns(input.before, input.after);
  const pick = (row: Row | null) => (row ? Object.fromEntries(changed.filter((k) => k in row).map((k) => [k, row[k]])) : null);
  const entry: AuditLogRow = {
    id: (tx.audit_log.at(-1)?.id ?? 0) + 1,
    organization_id: input.organizationId,
    occurred_at: (input.now ?? new Date()).toISOString(),
    actor_type: "user",
    actor_user_id: input.actorUserId,
    access_grant_id: null,
    action: input.action,
    table_name: input.tableName,
    record_id: input.recordId,
    changed_columns: changed,
    old_values: pick(input.before),
    new_values: pick(input.after),
    request_id: null,
  };
  tx.audit_log.push(entry);
  return entry;
}
