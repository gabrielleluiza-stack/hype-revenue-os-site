import { addDays, localDate, weekOf } from "@/core/calendar";
import {
  authorize,
  type AuthzContext,
  type PermissionKey,
  type ResourceRef,
} from "@/core/authorization";
import type {
  MetricDefinitionRow,
  MetricValueRow,
  OrgPeriodRow,
  Subject,
} from "@/demo/schema";

import {
  FORMULA_OP_LABEL,
  type MetricView,
  type MetricsTables,
  type SubjectKind,
  type SubjectView,
} from "../types";

type Db = Readonly<MetricsTables>;

export const sameSubject = (a: Subject, b: Subject) =>
  a.department_id === b.department_id &&
  a.team_id === b.team_id &&
  a.person_id === b.person_id;

export const subjectOf = (r: Subject): Subject => ({
  department_id: r.department_id,
  team_id: r.team_id,
  person_id: r.person_id,
});

export function subjectKind(s: Subject): SubjectKind {
  if (s.person_id) return "person";
  if (s.team_id) return "team";
  if (s.department_id) return "department";
  return "company";
}

/** Codifica o sujeito num valor de formulário: company, department:<id>, team:<id> ou person:<id>. */
export function encodeSubject(s: Subject): string {
  const kind = subjectKind(s);
  if (kind === "company") return "company";
  return `${kind}:${s.person_id ?? s.team_id ?? s.department_id}`;
}

export function decodeSubject(value: string): Subject | null {
  if (value === "company")
    return { department_id: null, team_id: null, person_id: null };
  const m = /^(department|team|person):([0-9a-f-]{36})$/.exec(value);
  if (!m) return null;
  return {
    department_id: m[1] === "department" ? m[2] : null,
    team_id: m[1] === "team" ? m[2] : null,
    person_id: m[1] === "person" ? m[2] : null,
  };
}

export function subjectView(db: Db, s: Subject): SubjectView {
  const kind = subjectKind(s);
  let label = "Empresa";
  if (kind === "person")
    label =
      db.org_people.find((p) => p.id === s.person_id)?.full_name ??
      "Pessoa removida";
  else if (kind === "team")
    label = db.teams.find((t) => t.id === s.team_id)?.name ?? "Equipe removida";
  else if (kind === "department")
    label =
      db.departments.find((d) => d.id === s.department_id)?.name ??
      "Departamento removido";
  return { kind, label, ...subjectOf(s) };
}

/**
 * O sujeito descrito pelas colunas que os escopos comparam (matriz: person_id, team_id, department_id).
 * Uma pessoa alcança pelo escopo da própria pessoa, das equipes de que participa e do departamento dela.
 */
export function subjectRefs(
  db: Db,
  s: Subject,
  extraOwners: (string | null | undefined)[] = [],
): ResourceRef[] {
  if (s.person_id) {
    const p = db.org_people.find((x) => x.id === s.person_id);
    const base: ResourceRef = {
      personId: s.person_id,
      ownerUserIds: [p?.user_id, ...extraOwners],
      departmentId: p?.department_id ?? null,
    };
    const teams = db.team_memberships
      .filter((m) => m.person_id === s.person_id && m.ended_on === null)
      .map((m) => m.team_id);
    return [base, ...teams.map((teamId) => ({ ...base, teamId }))];
  }
  return [
    {
      teamId: s.team_id,
      departmentId: s.department_id,
      ownerUserIds: extraOwners,
    },
  ];
}

export function authorizeSubject(
  db: Db,
  ctx: AuthzContext,
  permission: PermissionKey,
  s: Subject,
  extraOwners: (string | null | undefined)[] = [],
) {
  return subjectRefs(db, s, extraOwners).some((r) =>
    authorize(ctx, permission, r),
  );
}

/** Uma pessoa (pelo usuário) dentro de um escopo: usada para o dono de linha (HU-EXE-04). */
export function personRefsForUser(
  db: Db,
  organizationId: string,
  userId: string,
): ResourceRef[] {
  const p = db.org_people.find(
    (x) =>
      x.organization_id === organizationId &&
      x.user_id === userId &&
      x.archived_at === null,
  );
  if (!p) return [{ ownerUserIds: [userId] }];
  return subjectRefs(db, {
    department_id: null,
    team_id: null,
    person_id: p.id,
  });
}

export function orgToday(db: Db, organizationId: string, now: Date) {
  const org = db.organizations.find((o) => o.id === organizationId)!;
  const today = localDate(now, org.timezone);
  return {
    org,
    today,
    currentWeekStart: weekOf(today, org.week_starts_on).starts_on,
  };
}

/** Semanas (períodos `week`) da organização, em ordem. */
export function weekPeriods(db: Db, organizationId: string): OrgPeriodRow[] {
  return db.org_periods
    .filter(
      (p) => p.organization_id === organizationId && p.period_type === "week",
    )
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
}

/** RN-EXE-011: semana dentro da janela de lançamento (corrente e as 4 anteriores). */
export function withinEntryWindow(
  period: Pick<OrgPeriodRow, "starts_on">,
  currentWeekStart: string,
  backfill: number,
) {
  return (
    period.starts_on >= addDays(currentWeekStart, -7 * backfill) &&
    period.starts_on <= currentWeekStart
  );
}

export function currentValue(
  db: Db,
  metricId: string,
  s: Subject,
  periodId: string,
): MetricValueRow | undefined {
  return db.metric_values.find(
    (v) =>
      v.metric_id === metricId &&
      v.period_id === periodId &&
      v.is_current &&
      sameSubject(v, s),
  );
}

export function targetFor(
  db: Db,
  metricId: string,
  s: Subject,
  periodId: string,
) {
  return (
    db.metric_targets.find(
      (t) =>
        t.metric_id === metricId &&
        t.period_id === periodId &&
        sameSubject(t, s),
    ) ?? null
  );
}

export function memberName(db: Db, userId: string | null): string {
  if (!userId) return "Cálculo automático";
  return (
    db.profiles.find((p) => p.id === userId)?.full_name ?? "Pessoa removida"
  );
}

export function toMetricView(db: Db, m: MetricDefinitionRow): MetricView {
  const unitName = m.team_id
    ? (db.teams.find((t) => t.id === m.team_id)?.name ?? null)
    : m.department_id
      ? (db.departments.find((d) => d.id === m.department_id)?.name ?? null)
      : null;
  let formulaText: string | null = null;
  if (m.formula) {
    const names = m.formula.operands.map(
      (id) =>
        db.metric_definitions.find((x) => x.id === id)?.name ??
        "métrica removida",
    );
    const sep = { ratio: " ÷ ", sum: " + ", difference: " − ", product: " × " }[
      m.formula.op
    ];
    formulaText = `${FORMULA_OP_LABEL[m.formula.op].split(" ")[0]}: ${names.join(sep)}${m.formula.multiplier && m.formula.multiplier !== 1 ? ` × ${m.formula.multiplier}` : ""}`;
  }
  return {
    id: m.id,
    key: m.key,
    name: m.name,
    description: m.description,
    unit: m.unit,
    currency: m.currency,
    decimals: m.decimals,
    direction: m.direction,
    rollup: m.rollup,
    sourceType: m.source_type,
    version: m.version,
    unitName,
    formulaText,
    archived: m.archived_at !== null,
  };
}

export function subjectOptions(db: Db, org: string) {
  const people = db.org_people
    .filter(
      (p) =>
        p.organization_id === org &&
        p.archived_at === null &&
        p.employment_status !== "terminated",
    )
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "pt-BR"));
  return [
    { value: "company", label: "Empresa" },
    ...db.departments
      .filter((d) => d.organization_id === org && d.archived_at === null)
      .map((d) => ({
        value: `department:${d.id}`,
        label: `Departamento: ${d.name}`,
      })),
    ...db.teams
      .filter((t) => t.organization_id === org && t.archived_at === null)
      .map((t) => ({ value: `team:${t.id}`, label: `Equipe: ${t.name}` })),
    ...people.map((p) => ({
      value: `person:${p.id}`,
      label: `Pessoa: ${p.full_name}`,
    })),
  ];
}

export function ownerOptions(db: Db, org: string, at: Date) {
  return db.organization_members
    .filter(
      (m) =>
        m.organization_id === org &&
        m.status === "active" &&
        (!m.expires_at || new Date(m.expires_at) > at),
    )
    .map((m) => ({ value: m.user_id, label: memberName(db, m.user_id) }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

export function teamOptions(db: Db, org: string) {
  return db.teams
    .filter((t) => t.organization_id === org && t.archived_at === null)
    .map((t) => ({ value: t.id, label: t.name }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}
