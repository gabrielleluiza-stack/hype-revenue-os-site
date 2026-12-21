import { z } from "zod";

import {
  DomainError,
  parseInput,
  record,
  requirePermission,
} from "@/core/commands";
import type { AuthzContext } from "@/core/authorization";

import { METRICS_EVENTS } from "../events";
import { parseNumberInput } from "../format";
import {
  authorizeSubject,
  decodeSubject,
  sameSubject,
  weekPeriods,
} from "../queries/shared";
import type { MetricsTables } from "../types";

/** Uma meta vale por semana; um intervalo grava a mesma meta em cada semana dele (até um ano). */
const MAX_TARGET_WEEKS = 53;

export const setTargetSchema = z.object({
  metric_id: z.uuid(),
  subject: z
    .string("Escolha para quem vale a meta.")
    .min(1, "Escolha para quem vale a meta."),
  from_period_id: z.uuid("Escolha a semana inicial."),
  to_period_id: z.uuid("Escolha a semana final."),
  target_value: z.preprocess(
    parseNumberInput,
    z.number("Informe a meta.").finite("Informe a meta."),
  ),
  tolerance_pct: z.preprocess(
    parseNumberInput,
    z
      .number("Use de 0 a 100.")
      .min(0, "Use de 0 a 100.")
      .max(100, "Use de 0 a 100.")
      .default(10),
  ),
});

/**
 * HU-EXE-03. Define a meta numérica de uma métrica para um sujeito, semana a semana.
 * Único por (métrica, sujeito, período): uma meta já existente na semana é substituída. RN-EXE-014: sem meta, sem status.
 */
export function setTarget(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string; weeks: number } {
  requirePermission(ctx, "metrics.target.manage");
  const v = parseInput(setTargetSchema, input);
  const org = ctx.organizationId;
  const metric = tx.metric_definitions.find(
    (m) => m.id === v.metric_id && m.organization_id === org,
  );
  if (!metric) throw new DomainError("Métrica não encontrada.");
  if (metric.archived_at) throw new DomainError("Esta métrica está arquivada.");

  const s = decodeSubject(v.subject);
  if (!s)
    throw new DomainError("Confira os campos destacados.", {
      subject: "Escolha para quem vale a meta.",
    });
  const exists =
    (s.person_id === null ||
      tx.org_people.some(
        (p) => p.id === s.person_id && p.organization_id === org,
      )) &&
    (s.team_id === null ||
      tx.teams.some((t) => t.id === s.team_id && t.organization_id === org)) &&
    (s.department_id === null ||
      tx.departments.some(
        (d) => d.id === s.department_id && d.organization_id === org,
      ));
  if (!exists)
    throw new DomainError("Confira os campos destacados.", {
      subject: "Sujeito não encontrado.",
    });
  if (!authorizeSubject(tx, ctx, "metrics.target.manage", s))
    throw new DomainError("Seu papel não define metas para este sujeito.");

  const weeks = weekPeriods(tx, org);
  const from = weeks.findIndex((w) => w.id === v.from_period_id);
  const to = weeks.findIndex((w) => w.id === v.to_period_id);
  if (from < 0)
    throw new DomainError("Confira os campos destacados.", {
      from_period_id: "Semana não encontrada.",
    });
  if (to < 0)
    throw new DomainError("Confira os campos destacados.", {
      to_period_id: "Semana não encontrada.",
    });
  if (to < from)
    throw new DomainError("Confira os campos destacados.", {
      to_period_id: "A semana final precisa vir depois da inicial.",
    });
  if (to - from + 1 > MAX_TARGET_WEEKS)
    throw new DomainError("Confira os campos destacados.", {
      to_period_id: `Defina até ${MAX_TARGET_WEEKS} semanas de uma vez.`,
    });

  const stamp = now.toISOString();
  let lastId = "";
  for (const week of weeks.slice(from, to + 1)) {
    const existing = tx.metric_targets.find(
      (t) =>
        t.metric_id === metric.id &&
        t.period_id === week.id &&
        sameSubject(t, s),
    );
    if (existing) {
      const before = { ...existing };
      existing.target_value = v.target_value;
      existing.tolerance_pct = v.tolerance_pct;
      existing.updated_at = stamp;
      lastId = existing.id;
      record(
        tx,
        ctx,
        {
          action: "update",
          table: "metric_targets",
          id: existing.id,
          before,
          after: { ...existing },
          event: METRICS_EVENTS.targetSet,
          aggregate: "metric_targets",
          payload: { metric_id: metric.id, period_id: week.id },
        },
        now,
      );
    } else {
      const row = {
        id: crypto.randomUUID(),
        organization_id: org,
        metric_id: metric.id,
        ...s,
        period_id: week.id,
        target_value: v.target_value,
        tolerance_pct: v.tolerance_pct,
        created_by: ctx.userId,
        created_at: stamp,
        updated_at: stamp,
      };
      tx.metric_targets.push(row);
      lastId = row.id;
      record(
        tx,
        ctx,
        {
          action: "insert",
          table: "metric_targets",
          id: row.id,
          before: null,
          after: row,
          event: METRICS_EVENTS.targetSet,
          aggregate: "metric_targets",
          payload: { metric_id: metric.id, period_id: week.id },
        },
        now,
      );
    }
  }
  return { id: lastId, weeks: to - from + 1 };
}
