import type { OutboxEventRow } from "@/demo/schema";

/**
 * Eventos de domínio (outbox_events), gravados na mesma transação do comando (ADR-003).
 * Nome no formato dominio.entidade.verbo_passado. No modo demonstração ninguém consome a fila:
 * os eventos ficam registrados para inspeção e para as automações das próximas etapas.
 */
const EVENT_TYPE = /^[a-z_]+\.[a-z_]+\.[a-z_]+$/;

export function appendEvent(
  tx: { outbox_events: OutboxEventRow[] },
  input: {
    organizationId: string;
    actorUserId: string;
    eventType: string;
    aggregateType: string;
    aggregateId: string;
    payload: Record<string, unknown>;
    now?: Date;
  },
): OutboxEventRow {
  if (!EVENT_TYPE.test(input.eventType)) throw new Error(`Nome de evento fora do padrão: ${input.eventType}`);
  const id = crypto.randomUUID();
  const event: OutboxEventRow = {
    id,
    organization_id: input.organizationId,
    event_type: input.eventType,
    event_version: 1,
    aggregate_type: input.aggregateType,
    aggregate_id: input.aggregateId,
    payload: input.payload,
    idempotency_key: `${input.eventType}:${input.aggregateId}:${id}`,
    actor_user_id: input.actorUserId,
    occurred_at: (input.now ?? new Date()).toISOString(),
    dispatched_at: null,
  };
  tx.outbox_events.push(event);
  return event;
}
