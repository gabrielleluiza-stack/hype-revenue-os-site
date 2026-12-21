import { z } from "zod";

import {
  DomainError,
  optionalId,
  parseInput,
  record,
  requirePermission,
} from "@/core/commands";
import type { AuthzContext } from "@/core/authorization";
import type {
  MetricDefinitionRow,
  MetricValueRow,
  Subject,
} from "@/demo/schema";

import { METRICS_EVENTS } from "../events";
import { parseNumberInput } from "../format";
import { entryPermission } from "../queries/scorecard";
import {
  authorizeSubject,
  currentValue,
  orgToday,
  subjectOf,
} from "../queries/shared";
import { MAX_FORMULA_DEPTH, evaluateFormula } from "../status";
import type { MetricsTables } from "../types";

export const enterValueSchema = z.object({
  item_id: z.uuid(),
  period_id: z.uuid(),
  value: z.preprocess(
    parseNumberInput,
    z
      .number("Informe um número.")
      .finite("Informe um número.")
      .min(-1e14)
      .max(1e14),
  ),
  note: z.preprocess(
    optionalId,
    z.string().trim().max(500, "Até 500 caracteres.").optional(),
  ),
  reason: z.preprocess(
    optionalId,
    z
      .string()
      .trim()
      .min(3, "Explique em pelo menos 3 caracteres.")
      .max(500, "Até 500 caracteres.")
      .optional(),
  ),
});

/**
 * HU-EXE-05. Lança ou corrige o valor de uma linha do painel numa semana.
 * RN-EXE-010: no máximo um valor vigente por (métrica, sujeito, período); lançar de novo é correção, com motivo,
 *   e o valor anterior fica com is_current = false (nunca é apagado nem alterado além disso).
 * RN-EXE-011: só a semana corrente e as 4 anteriores; mais atrás, escopo `org` e motivo.
 * RN-EXE-012: recalcula as fórmulas que usam esta métrica no mesmo período e sujeito.
 */
export function enterValue(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string; corrected: boolean; recalculated: number } {
  requirePermission(ctx, "metrics.value.enter");
  const v = parseInput(enterValueSchema, input);
  const org = ctx.organizationId;

  const item = tx.scorecard_items.find(
    (i) => i.id === v.item_id && i.organization_id === org,
  );
  if (!item) throw new DomainError("Linha do painel não encontrada.");
  const s = subjectOf(item);
  if (!authorizeSubject(tx, ctx, "metrics.value.read", s))
    throw new DomainError("Linha do painel não encontrada.");
  const metric = tx.metric_definitions.find((m) => m.id === item.metric_id)!;
  if (metric.archived_at)
    throw new DomainError("Métrica arquivada não recebe valores novos.");
  if (metric.source_type !== "manual")
    throw new DomainError(
      "Esta métrica é calculada pelo sistema; o valor não é lançado à mão.",
    );

  const period = tx.org_periods.find(
    (p) =>
      p.id === v.period_id &&
      p.organization_id === org &&
      p.period_type === metric.periodicity,
  );
  if (!period) throw new DomainError("Semana não encontrada.");
  const { currentWeekStart } = orgToday(tx, org, now);
  if (period.starts_on > currentWeekStart)
    throw new DomainError("Não dá para lançar valores de semanas futuras.");

  const current = currentValue(tx, metric.id, s, period.id);
  const entry = entryPermission(
    tx,
    ctx,
    metric,
    s,
    period,
    currentWeekStart,
    [current?.entered_by ?? null],
    item.owner_user_id,
  );
  if (!entry.inScope)
    throw new DomainError(
      "Seu papel não lança valores para este sujeito (escopo de metrics.value.enter).",
    );
  if (!entry.allowed)
    throw new DomainError(
      "RN-EXE-011: só é possível lançar a semana corrente e as 4 anteriores. Mais atrás, só com escopo da organização inteira.",
    );
  if (entry.backfill && !v.reason)
    throw new DomainError("Confira os campos destacados.", {
      reason: "Lançamentos antigos exigem motivo.",
    });
  if (current && !v.reason)
    throw new DomainError("Confira os campos destacados.", {
      reason: "Uma correção exige motivo (RN-EXE-010).",
    });
  if (current && current.value === v.value)
    throw new DomainError("Confira os campos destacados.", {
      value: "O valor é igual ao vigente; nada a corrigir.",
    });

  const row = insertValue(
    tx,
    ctx,
    metric,
    s,
    period.id,
    v.value,
    {
      source: "manual",
      enteredBy: ctx.userId,
      note: v.note ?? (!current && v.reason ? v.reason : null),
      supersedes: current,
      reason: current ? v.reason! : null,
    },
    now,
  );
  const recalculated = recomputeFormulas(tx, ctx, metric.id, s, period.id, now);
  return { id: row.id, corrected: Boolean(current), recalculated };
}

function insertValue(
  tx: MetricsTables,
  ctx: AuthzContext,
  metric: MetricDefinitionRow,
  s: Subject,
  periodId: string,
  value: number,
  opts: {
    source: MetricValueRow["source"];
    enteredBy: string | null;
    note: string | null;
    supersedes: MetricValueRow | undefined;
    reason: string | null;
  },
  now: Date,
): MetricValueRow {
  const stamp = now.toISOString();
  if (opts.supersedes) {
    // A única coluna que muda num valor existente (dicionário E2: update só em is_current).
    const before = { ...opts.supersedes };
    opts.supersedes.is_current = false;
    record(
      tx,
      ctx,
      {
        action: "update",
        table: "metric_values",
        id: before.id,
        before,
        after: { ...opts.supersedes },
        event: METRICS_EVENTS.valueRecorded,
        aggregate: "metric_values",
        payload: {
          metric_id: metric.id,
          period_id: periodId,
          superseded: true,
        },
      },
      now,
    );
  }
  const row: MetricValueRow = {
    id: crypto.randomUUID(),
    organization_id: metric.organization_id,
    metric_id: metric.id,
    ...s,
    period_id: periodId,
    value,
    source: opts.source,
    definition_version: metric.version,
    entered_by: opts.enteredBy,
    note: opts.note,
    supersedes_id: opts.supersedes?.id ?? null,
    correction_reason: opts.supersedes ? opts.reason : null,
    is_current: true,
    created_at: stamp,
  };
  tx.metric_values.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "metric_values",
      id: row.id,
      before: null,
      after: row,
      event: METRICS_EVENTS.valueRecorded,
      aggregate: "metric_values",
      payload: {
        metric_id: metric.id,
        period_id: periodId,
        value_id: row.id,
        source: row.source,
        correction: Boolean(row.supersedes_id),
        ...s,
      },
    },
    now,
  );
  return row;
}

/**
 * RN-EXE-012: recalcula, em cascata (até a profundidade máxima), as fórmulas que usam a métrica alterada.
 * Operando sem valor ou divisão por zero: a fórmula fica sem valor vigente, nunca com zero.
 * No Supabase, isto roda no worker ao consumir metrics.value.recorded; no modo demonstração, na mesma escrita.
 */
export function recomputeFormulas(
  tx: MetricsTables,
  ctx: AuthzContext,
  changedMetricId: string,
  s: Subject,
  periodId: string,
  now: Date,
  depth = 1,
): number {
  if (depth > MAX_FORMULA_DEPTH) return 0;
  let count = 0;
  const dependents = tx.metric_definitions.filter(
    (m) =>
      m.organization_id === ctx.organizationId &&
      m.archived_at === null &&
      m.source_type === "formula" &&
      m.formula?.operands.includes(changedMetricId),
  );
  for (const f of dependents) {
    const operandValues = f.formula!.operands.map(
      (id) => currentValue(tx, id, s, periodId)?.value,
    );
    const result = evaluateFormula(f.formula!, operandValues);
    const existing = currentValue(tx, f.id, s, periodId);
    if (result === null) {
      if (!existing) continue;
      const before = { ...existing };
      existing.is_current = false;
      record(
        tx,
        ctx,
        {
          action: "update",
          table: "metric_values",
          id: existing.id,
          before,
          after: { ...existing },
          event: METRICS_EVENTS.valueRecorded,
          aggregate: "metric_values",
          payload: { metric_id: f.id, period_id: periodId, cleared: true },
        },
        now,
      );
    } else {
      if (
        existing &&
        existing.value === result &&
        existing.definition_version === f.version
      )
        continue;
      insertValue(
        tx,
        ctx,
        f,
        s,
        periodId,
        result,
        {
          source: "formula",
          enteredBy: null,
          note: null,
          supersedes: existing,
          reason: existing
            ? "Recalculado: um operando da fórmula mudou."
            : null,
        },
        now,
      );
    }
    count += 1 + recomputeFormulas(tx, ctx, f.id, s, periodId, now, depth + 1);
  }
  return count;
}
