import type { AuthzContext } from "@/core/authorization";
import type { OrgPeriodRow, Subject } from "@/demo/schema";

import { formatMetricValue } from "../format";
import { valueStatus, type ValueStatus } from "../status";
import type { MetricsTables } from "../types";
import {
  authorizeSubject,
  currentValue,
  subjectView,
  targetFor,
} from "./shared";

type Db = Readonly<MetricsTables>;

export type GoalProgress = {
  metricId: string;
  metricName: string;
  subjectLabel: string;
  /** Sem `metrics.value.read` no sujeito: o objetivo aparece sem números. */
  restricted: boolean;
  value: string | null;
  valuePeriod: string | null;
  target: string | null;
  finalTarget: string | null;
  finalPeriod: string | null;
  /** null quando não há meta para comparar (RN-EXE-014: o sistema nunca inventa meta). */
  status: ValueStatus | null;
};

/**
 * RN-EXE-027: status derivado de um objetivo com métrica, pela meta do período final (RN-EXE-013).
 * O período final é o da periodicidade da métrica que contém `endsOn`.
 * [Hipótese] EX-08: antes do fim, vale o último valor lançado até o período final, comparado com a
 * meta do período desse valor; sem meta nesse período, com a meta do período final.
 */
export function goalProgress(
  db: Db,
  ctx: AuthzContext,
  input: { metricId: string; subject: Subject; endsOn: string },
): GoalProgress | null {
  const metric = db.metric_definitions.find(
    (m) =>
      m.id === input.metricId && m.organization_id === ctx.organizationId,
  );
  if (!metric) return null;
  const base = {
    metricId: metric.id,
    metricName: metric.name,
    subjectLabel: subjectView(db, input.subject).label,
  };
  if (!authorizeSubject(db, ctx, "metrics.value.read", input.subject))
    return {
      ...base,
      restricted: true,
      value: null,
      valuePeriod: null,
      target: null,
      finalTarget: null,
      finalPeriod: null,
      status: null,
    };

  const periods: OrgPeriodRow[] = db.org_periods
    .filter(
      (p) =>
        p.organization_id === ctx.organizationId &&
        p.period_type === metric.periodicity,
    )
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const finalIdx = periods.findIndex(
    (p) => p.starts_on <= input.endsOn && p.ends_on >= input.endsOn,
  );
  const final = finalIdx >= 0 ? periods[finalIdx] : null;
  const finalTarget = final
    ? targetFor(db, metric.id, input.subject, final.id)
    : null;

  let valueRow = null;
  let valuePeriod: OrgPeriodRow | null = null;
  for (let i = finalIdx >= 0 ? finalIdx : periods.length - 1; i >= 0; i--) {
    const v = currentValue(db, metric.id, input.subject, periods[i].id);
    if (v) {
      valueRow = v;
      valuePeriod = periods[i];
      break;
    }
  }
  const ownTarget = valuePeriod
    ? targetFor(db, metric.id, input.subject, valuePeriod.id)
    : null;
  const target = ownTarget ?? finalTarget;
  return {
    ...base,
    restricted: false,
    value: valueRow ? formatMetricValue(metric, valueRow.value) : null,
    valuePeriod: valuePeriod?.label ?? null,
    target: target ? formatMetricValue(metric, target.target_value) : null,
    finalTarget: finalTarget
      ? formatMetricValue(metric, finalTarget.target_value)
      : null,
    finalPeriod: final?.label ?? null,
    status: valueStatus(valueRow?.value, target, metric.direction),
  };
}

/** Métricas da organização para ligar a um objetivo (só nome e id; ler a definição não expõe valores). */
export function metricChoices(db: Db, ctx: AuthzContext) {
  return db.metric_definitions
    .filter(
      (m) => m.organization_id === ctx.organizationId && !m.archived_at,
    )
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    .map((m) => ({ id: m.id, name: m.name }));
}
