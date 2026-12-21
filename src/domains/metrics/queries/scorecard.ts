import { authorize, can, type AuthzContext } from "@/core/authorization";
import type {
  MetricDefinitionRow,
  OrgPeriodRow,
  ScorecardItemRow,
  Subject,
} from "@/demo/schema";

import { formatMetricValue } from "../format";
import { valueStatus } from "../status";
import {
  BACKFILL_PERIODS,
  GRID_WEEKS,
  MAX_SCORECARD_ITEMS,
  type GridCell,
  type GridRow,
  type GridWeek,
  type MetricsTables,
} from "../types";
import {
  authorizeSubject,
  currentValue,
  encodeSubject,
  memberName,
  orgToday,
  subjectOf,
  subjectView,
  targetFor,
  toMetricView,
  weekPeriods,
  withinEntryWindow,
  subjectOptions,
  ownerOptions,
} from "./shared";

type Db = Readonly<MetricsTables>;

const shortRange = (p: OrgPeriodRow) => {
  const [, m1, d1] = p.starts_on.split("-");
  return `${d1}/${m1}`;
};

export function visibleScorecards(db: Db, ctx: AuthzContext) {
  return db.scorecards
    .filter(
      (s) => s.organization_id === ctx.organizationId && s.archived_at === null,
    )
    .filter((s) =>
      authorize(ctx, "metrics.scorecard.read", { teamId: s.team_id }),
    )
    .map((s) => ({
      id: s.id,
      name: s.name,
      teamId: s.team_id,
      teamName: s.team_id
        ? (db.teams.find((t) => t.id === s.team_id)?.name ?? null)
        : null,
      items: db.scorecard_items.filter((i) => i.scorecard_id === s.id).length,
    }))
    .sort((a, b) =>
      a.teamId === null
        ? -1
        : b.teamId === null
          ? 1
          : a.name.localeCompare(b.name, "pt-BR"),
    );
}

/**
 * O sujeito está ao alcance de metrics.value.enter? Pelo escopo da matriz ou, D-17, por ser dono da linha
 * do painel: quem responde pela linha lança o valor dela, mesmo com escopo `own` e sujeito equipe.
 */
export function canEnterSubject(
  db: Db,
  ctx: AuthzContext,
  s: Subject,
  extraOwners: (string | null)[] = [],
  lineOwnerUserId: string | null = null,
): boolean {
  if (authorizeSubject(db, ctx, "metrics.value.enter", s, extraOwners)) return true;
  return lineOwnerUserId === ctx.userId && can(ctx, "metrics.value.enter");
}

/** Pode lançar um valor desta métrica, sujeito e semana? (RN-EXE-011, escopo de metrics.value.enter, D-17) */
export function entryPermission(
  db: Db,
  ctx: AuthzContext,
  metric: MetricDefinitionRow,
  s: Subject,
  period: OrgPeriodRow,
  currentWeekStart: string,
  extraOwners: (string | null)[] = [],
  lineOwnerUserId: string | null = null,
): { allowed: boolean; backfill: boolean; inScope: boolean } {
  const inScope = canEnterSubject(db, ctx, s, extraOwners, lineOwnerUserId);
  if (metric.source_type !== "manual" || metric.archived_at !== null)
    return { allowed: false, backfill: false, inScope };
  if (period.starts_on > currentWeekStart)
    return { allowed: false, backfill: false, inScope };
  if (!inScope) return { allowed: false, backfill: false, inScope };
  if (withinEntryWindow(period, currentWeekStart, BACKFILL_PERIODS))
    return { allowed: true, backfill: false, inScope };
  // Mais atrás, só com escopo org (e motivo, cobrado no comando).
  return { allowed: authorize(ctx, "metrics.value.enter", {}), backfill: true, inScope };
}

/**
 * Tela 3: grade métrica × últimas 13 semanas. Cada célula traz valor, meta e status (cor + ícone + texto na tela).
 * Linhas cujo sujeito está fora do escopo de leitura não aparecem (contadas em `hiddenRows`).
 */
export function scorecardGrid(
  db: Db,
  ctx: AuthzContext,
  opts: { scorecardId?: string } = {},
  now = new Date(),
) {
  const scorecards = visibleScorecards(db, ctx);
  const selected =
    scorecards.find((s) => s.id === opts.scorecardId) ?? scorecards[0] ?? null;
  const { currentWeekStart } = orgToday(db, ctx.organizationId, now);
  const allWeeks = weekPeriods(db, ctx.organizationId);
  const end = allWeeks.findIndex((w) => w.starts_on === currentWeekStart);
  const periods =
    end >= 0 ? allWeeks.slice(Math.max(0, end - GRID_WEEKS + 1), end + 1) : [];
  const weeks: GridWeek[] = periods.map((p) => ({
    id: p.id,
    label: p.label,
    shortLabel: shortRange(p),
    startsOn: p.starts_on,
    endsOn: p.ends_on,
    current: p.starts_on === currentWeekStart,
  }));

  const rows: GridRow[] = [];
  let hiddenRows = 0;
  if (selected) {
    const items = db.scorecard_items
      .filter((i) => i.scorecard_id === selected.id)
      .sort((a, b) => a.position - b.position);
    for (const item of items) {
      const metric = db.metric_definitions.find(
        (m) => m.id === item.metric_id,
      )!;
      const s = subjectOf(item);
      if (!authorizeSubject(db, ctx, "metrics.value.read", s)) {
        hiddenRows++;
        continue;
      }
      rows.push(toRow(db, ctx, item, metric, periods, currentWeekStart));
    }
  }

  return {
    scorecards,
    scorecard: selected,
    weeks,
    rows,
    hiddenRows,
    canManage: selected
      ? authorize(ctx, "metrics.scorecard.manage", { teamId: selected.teamId })
      : false,
    canCreateScorecard: can(ctx, "metrics.scorecard.manage"),
    maxItems: MAX_SCORECARD_ITEMS,
  };
}

function toRow(
  db: Db,
  ctx: AuthzContext,
  item: ScorecardItemRow,
  metric: MetricDefinitionRow,
  periods: OrgPeriodRow[],
  currentWeekStart: string,
): GridRow {
  const s = subjectOf(item);
  let lastVersion: number | null = null;
  const cells: GridCell[] = periods.map((p) => {
    const v = currentValue(db, metric.id, s, p.id);
    const t = targetFor(db, metric.id, s, p.id);
    const versionBreak =
      v !== undefined &&
      lastVersion !== null &&
      v.definition_version !== lastVersion;
    if (v) lastVersion = v.definition_version;
    const future = p.starts_on > currentWeekStart;
    return {
      periodId: p.id,
      value: v?.value ?? null,
      display: formatMetricValue(metric, v?.value, { compact: true }),
      target: t?.target_value ?? null,
      targetDisplay: t
        ? formatMetricValue(metric, t.target_value, { compact: true })
        : null,
      // A semana corrente ainda está em andamento: sem valor, ela não conta como `no_data`.
      status:
        !v && p.starts_on === currentWeekStart
          ? null
          : future
            ? null
            : valueStatus(v?.value, t, metric.direction),
      corrected: Boolean(v?.supersedes_id),
      versionBreak,
      canEnter: entryPermission(db, ctx, metric, s, p, currentWeekStart, [], item.owner_user_id)
        .allowed,
    };
  });
  return {
    itemId: item.id,
    metric: toMetricView(db, metric),
    subject: subjectView(db, s),
    ownerUserId: item.owner_user_id,
    ownerName: memberName(db, item.owner_user_id),
    cells,
  };
}

/** Lançar e corrigir (HU-EXE-05): a célula com histórico completo. null fora do escopo (a rota responde 404). */
export function cellDetail(
  db: Db,
  ctx: AuthzContext,
  itemId: string,
  periodId: string,
  now = new Date(),
) {
  const item = db.scorecard_items.find(
    (i) => i.id === itemId && i.organization_id === ctx.organizationId,
  );
  if (!item) return null;
  const scorecard = db.scorecards.find((s) => s.id === item.scorecard_id)!;
  if (!authorize(ctx, "metrics.scorecard.read", { teamId: scorecard.team_id }))
    return null;
  const s = subjectOf(item);
  if (!authorizeSubject(db, ctx, "metrics.value.read", s)) return null;
  const period = db.org_periods.find(
    (p) =>
      p.id === periodId &&
      p.organization_id === ctx.organizationId &&
      p.period_type === "week",
  );
  if (!period) return null;
  const metric = db.metric_definitions.find((m) => m.id === item.metric_id)!;
  const { currentWeekStart, org } = orgToday(db, ctx.organizationId, now);
  const current = currentValue(db, metric.id, s, period.id);
  const target = targetFor(db, metric.id, s, period.id);
  const history = db.metric_values
    .filter(
      (v) =>
        v.metric_id === metric.id &&
        v.period_id === period.id &&
        v.person_id === s.person_id &&
        v.team_id === s.team_id &&
        v.department_id === s.department_id,
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((v) => ({
      id: v.id,
      value: v.value,
      display: formatMetricValue(metric, v.value),
      isCurrent: v.is_current,
      source: v.source,
      enteredBy: memberName(db, v.entered_by),
      note: v.note,
      correctionReason: v.correction_reason,
      definitionVersion: v.definition_version,
      createdAt: v.created_at,
    }));
  const entry = entryPermission(
    db,
    ctx,
    metric,
    s,
    period,
    currentWeekStart,
    [current?.entered_by ?? null],
    item.owner_user_id,
  );
  return {
    scorecard: { id: scorecard.id, name: scorecard.name },
    itemId: item.id,
    metric: toMetricView(db, metric),
    subject: subjectView(db, s),
    subjectValue: encodeSubject(s),
    ownerName: memberName(db, item.owner_user_id),
    period: {
      id: period.id,
      label: period.label,
      startsOn: period.starts_on,
      endsOn: period.ends_on,
      future: period.starts_on > currentWeekStart,
    },
    current: current
      ? {
          value: current.value,
          display: formatMetricValue(metric, current.value),
        }
      : null,
    target: target
      ? {
          value: target.target_value,
          display: formatMetricValue(metric, target.target_value),
          tolerance: target.tolerance_pct,
        }
      : null,
    status: valueStatus(current?.value, target, metric.direction),
    history,
    canEnter: entry.allowed,
    backfill: entry.backfill,
    timezone: org.timezone,
  };
}

/** Montar o painel (HU-EXE-04): linhas atuais e opções para adicionar. */
export function scorecardEditor(
  db: Db,
  ctx: AuthzContext,
  scorecardId: string,
  now = new Date(),
) {
  const sc = db.scorecards.find(
    (s) =>
      s.id === scorecardId &&
      s.organization_id === ctx.organizationId &&
      s.archived_at === null,
  );
  if (!sc || !authorize(ctx, "metrics.scorecard.read", { teamId: sc.team_id }))
    return null;
  const canManage = authorize(ctx, "metrics.scorecard.manage", {
    teamId: sc.team_id,
  });
  const items = db.scorecard_items
    .filter((i) => i.scorecard_id === sc.id)
    .sort((a, b) => a.position - b.position)
    .map((i) => ({
      id: i.id,
      metricName:
        db.metric_definitions.find((m) => m.id === i.metric_id)?.name ??
        "Métrica removida",
      subject: subjectView(db, subjectOf(i)),
      ownerName: memberName(db, i.owner_user_id),
      position: i.position,
    }));
  const org = ctx.organizationId;
  const metrics = db.metric_definitions
    .filter((m) => m.organization_id === org && m.archived_at === null)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    .map((m) => ({ id: m.id, name: m.name }));
  return {
    scorecard: {
      id: sc.id,
      name: sc.name,
      teamId: sc.team_id,
      teamName: sc.team_id
        ? (db.teams.find((t) => t.id === sc.team_id)?.name ?? null)
        : null,
    },
    items,
    canManage,
    full: items.length >= MAX_SCORECARD_ITEMS,
    maxItems: MAX_SCORECARD_ITEMS,
    metrics,
    subjects: subjectOptions(db, org),
    owners: ownerOptions(db, org, now),
  };
}

/**
 * RN-EXE-015: linhas de painel sem valor da semana anterior, com o dono a notificar.
 * O agendamento (terça, 9h no fuso da organização, configurável) é do worker, que emite metrics.value.missing
 * para cada item; esta função é a regra, sem efeito colateral.
 */
export function missingLastWeek(
  db: Db,
  organizationId: string,
  now = new Date(),
) {
  const { currentWeekStart } = orgToday(db, organizationId, now);
  const weeks = weekPeriods(db, organizationId);
  const last =
    weeks[weeks.findIndex((w) => w.starts_on === currentWeekStart) - 1];
  if (!last) return [];
  const seen = new Set<string>();
  const out: {
    itemId: string;
    scorecardId: string;
    metricId: string;
    ownerUserId: string;
    periodId: string;
  }[] = [];
  for (const item of db.scorecard_items.filter(
    (i) => i.organization_id === organizationId,
  )) {
    const sc = db.scorecards.find((s) => s.id === item.scorecard_id);
    const metric = db.metric_definitions.find((m) => m.id === item.metric_id);
    if (
      !sc ||
      sc.archived_at ||
      !metric ||
      metric.archived_at ||
      metric.source_type !== "manual"
    )
      continue;
    if (currentValue(db, metric.id, subjectOf(item), last.id)) continue;
    const key = `${item.owner_user_id}|${metric.id}|${encodeSubject(item)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      itemId: item.id,
      scorecardId: sc.id,
      metricId: metric.id,
      ownerUserId: item.owner_user_id,
      periodId: last.id,
    });
  }
  return out;
}
