import { authorize, can, type AuthzContext } from "@/core/authorization";
import type { MetricDefinitionRow } from "@/demo/schema";

import { formatMetricValue } from "../format";
import { valueStatus } from "../status";
import { GRID_WEEKS, type MetricsTables } from "../types";
import {
  authorizeSubject,
  currentValue,
  decodeSubject,
  encodeSubject,
  memberName,
  orgToday,
  subjectOf,
  subjectOptions,
  subjectView,
  targetFor,
  toMetricView,
  weekPeriods,
} from "./shared";

type Db = Readonly<MetricsTables>;

/** Leem o catálogo quem lê valores ou gerencia definições (a matriz não tem permissão de leitura própria) [Hipótese]. */
export function canSeeCatalog(ctx: AuthzContext) {
  return (
    can(ctx, "metrics.value.read") || can(ctx, "metrics.definition.manage")
  );
}

const defRef = (m: Pick<MetricDefinitionRow, "department_id" | "team_id">) => ({
  departmentId: m.department_id,
  teamId: m.team_id,
});

/** Tela 4: catálogo de métricas. */
export function metricCatalog(db: Db, ctx: AuthzContext) {
  if (!canSeeCatalog(ctx)) return null;
  const metrics = db.metric_definitions
    .filter((m) => m.organization_id === ctx.organizationId)
    .sort(
      (a, b) =>
        Number(a.archived_at !== null) - Number(b.archived_at !== null) ||
        a.name.localeCompare(b.name, "pt-BR"),
    )
    .map((m) => ({
      ...toMetricView(db, m),
      scorecards: new Set(
        db.scorecard_items
          .filter((i) => i.metric_id === m.id)
          .map((i) => i.scorecard_id),
      ).size,
    }));
  return { metrics, canCreate: can(ctx, "metrics.definition.manage") };
}

/** Detalhe da métrica: definição, versões e, por sujeito, metas e valores das últimas semanas. */
export function metricDetail(
  db: Db,
  ctx: AuthzContext,
  metricId: string,
  now = new Date(),
) {
  if (!canSeeCatalog(ctx)) return null;
  const m = db.metric_definitions.find(
    (x) => x.id === metricId && x.organization_id === ctx.organizationId,
  );
  if (!m) return null;
  const { currentWeekStart } = orgToday(db, ctx.organizationId, now);
  const weeks = weekPeriods(db, ctx.organizationId);
  const end = weeks.findIndex((w) => w.starts_on === currentWeekStart);
  const recent =
    end >= 0 ? weeks.slice(Math.max(0, end - GRID_WEEKS + 1), end + 1) : [];

  // Sujeitos com meta ou valor, só os que a pessoa pode ler.
  const keyed = new Map<string, ReturnType<typeof subjectOf>>();
  for (const r of [...db.metric_targets, ...db.metric_values].filter(
    (x) => x.metric_id === m.id,
  ))
    keyed.set(encodeSubject(r), subjectOf(r));
  const subjects = [...keyed.values()]
    .filter((s) => authorizeSubject(db, ctx, "metrics.value.read", s))
    .map((s) => ({
      subject: subjectView(db, s),
      weeks: recent.map((p) => {
        const v = currentValue(db, m.id, s, p.id);
        const t = targetFor(db, m.id, s, p.id);
        return {
          periodId: p.id,
          label: p.label,
          value: formatMetricValue(m, v?.value),
          target: t ? formatMetricValue(m, t.target_value) : null,
          tolerance: t?.tolerance_pct ?? null,
          status:
            p.starts_on === currentWeekStart && !v
              ? null
              : valueStatus(v?.value, t, m.direction),
          version: v?.definition_version ?? null,
        };
      }),
    }))
    .sort((a, b) => a.subject.label.localeCompare(b.subject.label, "pt-BR"));

  const versions = db.metric_definition_versions
    .filter((v) => v.metric_id === m.id)
    .sort((a, b) => b.version - a.version)
    .map((v) => ({
      version: v.version,
      createdAt: v.created_at,
      createdBy: memberName(db, v.created_by),
      snapshot: v.snapshot,
    }));

  const usedIn = db.metric_definitions
    .filter((x) => x.formula?.operands.includes(m.id))
    .map((x) => ({ id: x.id, name: x.name }));
  const usage = db.scorecard_items
    .filter((i) => i.metric_id === m.id)
    .map((i) => db.scorecards.find((s) => s.id === i.scorecard_id)?.name ?? "");

  return {
    metric: toMetricView(db, m),
    departmentId: m.department_id,
    teamId: m.team_id,
    formula: m.formula,
    hasValues: db.metric_values.some((v) => v.metric_id === m.id),
    subjects,
    versions,
    usedIn,
    scorecards: [...new Set(usage)].filter(Boolean),
    canEdit: authorize(ctx, "metrics.definition.manage", defRef(m)),
    canSetTargets: can(ctx, "metrics.target.manage") && m.archived_at === null,
    targetSubjects: subjectOptions(db, ctx.organizationId).filter((o) => {
      const s = decodeSubject(o.value);
      return (
        s !== null && authorizeSubject(db, ctx, "metrics.target.manage", s)
      );
    }),
    upcomingWeeks: weeks
      .filter(
        (w) =>
          w.starts_on >= recent[0]?.starts_on &&
          w.starts_on <= addWeeks(currentWeekStart, 26),
      )
      .map((w) => ({
        value: w.id,
        label: w.label,
        current: w.starts_on === currentWeekStart,
      })),
  };
}

const addWeeks = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7 * n);
  return d.toISOString().slice(0, 10);
};

/** Opções do formulário de métrica (criar e editar). */
export function metricFormOptions(
  db: Db,
  ctx: AuthzContext,
  editingId?: string,
) {
  const org = ctx.organizationId;
  return {
    canCreate: can(ctx, "metrics.definition.manage"),
    canCompany: authorize(ctx, "metrics.definition.manage", {}),
    departments: db.departments
      .filter((d) => d.organization_id === org && d.archived_at === null)
      .filter((d) =>
        authorize(ctx, "metrics.definition.manage", { departmentId: d.id }),
      )
      .map((d) => ({ value: d.id, label: d.name })),
    teams: db.teams
      .filter((t) => t.organization_id === org && t.archived_at === null)
      .filter((t) =>
        authorize(ctx, "metrics.definition.manage", { teamId: t.id }),
      )
      .map((t) => ({ value: t.id, label: t.name })),
    operands: db.metric_definitions
      .filter(
        (m) =>
          m.organization_id === org &&
          m.archived_at === null &&
          m.id !== editingId &&
          m.periodicity === "week",
      )
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((m) => ({ value: m.id, label: m.name })),
    defaultCurrency:
      db.organizations.find((o) => o.id === org)?.default_currency ?? "BRL",
  };
}
