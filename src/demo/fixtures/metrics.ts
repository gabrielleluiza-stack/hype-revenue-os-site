import { addDays, localDate, weekOf } from "@/core/calendar";

import type {
  DemoDatabase,
  MetricDefinitionRow,
  MetricDirection,
  MetricFormula,
  MetricRollup,
  MetricUnit,
  MetricValueRow,
  Subject,
} from "../schema";
import { SEEDED_AT, demoId } from "./ids";
import { NUVEM } from "./organizations";
import { BIANCA, MARINA, OTHER_MEMBERS, RAFAEL } from "./profiles";
import {
  litoralDadosStructure,
  nuvemAgilStructure,
  type StructureSpec,
} from "./structure";

/**
 * Métricas, metas e painéis fictícios (E2, ADR-008), com 12 semanas de histórico relativas a hoje.
 * Os números são inventados e falam de uma empresa de software pequena (D-03).
 * Algumas linhas ficam sem o valor da semana passada, para o painel mostrar `no_data`.
 */

type MetricSpec = {
  key: string;
  name: string;
  description: string;
  unit: MetricUnit;
  direction: MetricDirection;
  rollup: MetricRollup;
  decimals?: number;
  department?: string;
  team?: string;
  formula?: {
    op: MetricFormula["op"];
    operands: string[];
    multiplier?: number;
  };
  /** Semanas atrás (relativas à corrente) em que a definição ganhou a versão 2 (RN-EXE-016). */
  versionedWeeksAgo?: number;
};

type SubjectSpec = { team?: string; person?: string; department?: string };

type LineSpec = {
  metric: string;
  subject?: SubjectSpec;
  owner: string;
  target: number;
  tolerance?: number;
  /** Valor base e variação semanal; tendência soma por semana. */
  base: number;
  noise: number;
  trend?: number;
  /** Semanas (1 = a passada) sem valor lançado. */
  missing?: number[];
};

type ScorecardSpec = { name: string; team?: string; lines: LineSpec[] };

type OrgMetricsSpec = {
  metrics: MetricSpec[];
  scorecards: ScorecardSpec[];
  correction?: {
    metric: string;
    subject?: SubjectSpec;
    weeksAgo: number;
    from: number;
    reason: string;
  };
};

const NUVEM_METRICS: OrgMetricsSpec = {
  metrics: [
    {
      key: "receita-recorrente-mensal",
      name: "Receita recorrente mensal",
      description:
        "Soma das mensalidades ativas no último dia da semana, sem impostos.",
      unit: "currency",
      direction: "higher_is_better",
      rollup: "last",
      department: "fin",
    },
    {
      key: "clientes-ativos",
      name: "Clientes ativos",
      description: "Contas com assinatura ativa no último dia da semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "last",
      department: "cs",
    },
    {
      key: "tickets-abertos",
      name: "Chamados de suporte abertos",
      description:
        "Chamados sem solução no fim da semana, de qualquer prioridade.",
      unit: "count",
      direction: "lower_is_better",
      rollup: "last",
      department: "cs",
      versionedWeeksAgo: 5,
    },
    {
      key: "leads-aceitos",
      name: "Leads aceitos",
      description:
        "Leads que a pré-vendas aceitou como dentro do perfil de cliente ideal na semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "prevendas",
    },
    {
      key: "reunioes-agendadas",
      name: "Reuniões agendadas",
      description:
        "Primeiras reuniões marcadas com leads aceitos, por pessoa de pré-vendas.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "prevendas",
    },
    {
      key: "oportunidades-trabalhadas",
      name: "Oportunidades trabalhadas",
      description:
        "Oportunidades que tiveram desfecho (ganho ou perda) na semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "fechamento",
    },
    {
      key: "propostas-enviadas",
      name: "Propostas enviadas",
      description: "Propostas comerciais enviadas na semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "fechamento",
    },
    {
      key: "negocios-ganhos",
      name: "Negócios ganhos",
      description: "Contratos assinados na semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "fechamento",
    },
    {
      key: "taxa-de-conversao",
      name: "Taxa de conversão",
      description:
        "Negócios ganhos divididos pelas oportunidades trabalhadas na semana, em pontos percentuais.",
      unit: "percent",
      direction: "higher_is_better",
      rollup: "avg",
      decimals: 1,
      team: "fechamento",
      formula: {
        op: "ratio",
        operands: ["negocios-ganhos", "oportunidades-trabalhadas"],
        multiplier: 100,
      },
    },
  ],
  scorecards: [
    {
      name: "Painel da empresa",
      lines: [
        {
          metric: "receita-recorrente-mensal",
          owner: "fernando",
          target: 125_000,
          tolerance: 5,
          base: 117_500,
          noise: 900,
          trend: 650,
        },
        {
          metric: "clientes-ativos",
          owner: "helena",
          target: 215,
          tolerance: 3,
          base: 204,
          noise: 2,
          trend: 0.9,
        },
        {
          metric: "tickets-abertos",
          owner: "helena",
          target: 35,
          base: 41,
          noise: 5,
          trend: -0.4,
          missing: [1],
        },
        {
          metric: "negocios-ganhos",
          subject: { team: "fechamento" },
          owner: "rafael",
          target: 3,
          tolerance: 34,
          base: 3,
          noise: 1.6,
        },
      ],
    },
    {
      name: "Painel de Pré-vendas",
      team: "prevendas",
      lines: [
        {
          metric: "leads-aceitos",
          subject: { team: "prevendas" },
          owner: "larissa",
          target: 60,
          base: 56,
          noise: 8,
        },
        {
          metric: "reunioes-agendadas",
          subject: { person: "bianca" },
          owner: "bianca",
          target: 12,
          tolerance: 17,
          base: 11,
          noise: 3,
        },
        {
          metric: "reunioes-agendadas",
          subject: { person: "diego" },
          owner: "rafael",
          target: 12,
          tolerance: 17,
          base: 10,
          noise: 3,
          missing: [1],
        },
        {
          metric: "reunioes-agendadas",
          subject: { person: "ricardo" },
          owner: "rafael",
          target: 10,
          tolerance: 20,
          base: 7,
          noise: 2,
          trend: 0.25,
        },
      ],
    },
    {
      name: "Painel de Fechamento",
      team: "fechamento",
      lines: [
        {
          metric: "oportunidades-trabalhadas",
          subject: { team: "fechamento" },
          owner: "rafael",
          target: 12,
          base: 12,
          noise: 3,
        },
        {
          metric: "propostas-enviadas",
          subject: { person: "thiago" },
          owner: "thiago",
          target: 6,
          tolerance: 17,
          base: 6,
          noise: 2,
        },
        {
          metric: "propostas-enviadas",
          subject: { person: "camila" },
          owner: "rafael",
          target: 6,
          tolerance: 17,
          base: 5,
          noise: 2,
        },
        // Negócios ganhos da equipe já está no painel da empresa; aqui aparece de novo como linha da equipe.
        {
          metric: "negocios-ganhos",
          subject: { team: "fechamento" },
          owner: "rafael",
          target: 3,
          tolerance: 34,
          base: 3,
          noise: 1.6,
        },
        {
          metric: "taxa-de-conversao",
          subject: { team: "fechamento" },
          owner: "rafael",
          target: 25,
          tolerance: 20,
          base: 0,
          noise: 0,
        },
      ],
    },
  ],
  correction: {
    metric: "leads-aceitos",
    subject: { team: "prevendas" },
    weeksAgo: 3,
    from: 49,
    reason:
      "Os leads do evento de quinta foram importados depois do lançamento.",
  },
};

const LITORAL_METRICS: OrgMetricsSpec = {
  metrics: [
    {
      key: "receita-recorrente-mensal",
      name: "Receita recorrente mensal",
      description: "Soma das mensalidades ativas no último dia da semana.",
      unit: "currency",
      direction: "higher_is_better",
      rollup: "last",
    },
    {
      key: "clientes-ativos",
      name: "Clientes ativos",
      description: "Contas com assinatura ativa no fim da semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "last",
    },
    {
      key: "demonstracoes-realizadas",
      name: "Demonstrações realizadas",
      description: "Demonstrações do produto feitas na semana.",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      team: "vendas",
    },
  ],
  scorecards: [
    {
      name: "Painel da empresa",
      lines: [
        {
          metric: "receita-recorrente-mensal",
          owner: "marina",
          target: 48_000,
          tolerance: 5,
          base: 45_200,
          noise: 400,
          trend: 180,
        },
        {
          metric: "clientes-ativos",
          owner: "marina",
          target: 64,
          tolerance: 3,
          base: 60,
          noise: 1,
          trend: 0.3,
        },
        {
          metric: "demonstracoes-realizadas",
          subject: { team: "vendas" },
          owner: "roberta",
          target: 8,
          base: 7,
          noise: 2,
        },
      ],
    },
  ],
};

const HISTORY_WEEKS = 12;
const TARGET_WEEKS_AHEAD = 4;

const USER_BY_KEY: Record<string, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  bianca: BIANCA.id,
  ...Object.fromEntries(
    Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id]),
  ),
};

/** Gerador pseudoaleatório determinístico (mulberry32): os mesmos números a cada reinício. */
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (date: string, hour = 12) =>
  `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;

export function addMetrics(db: DemoDatabase, orgN: number, now: Date) {
  const orgId = demoId("organization", orgN, 1);
  const org = db.organizations.find((o) => o.id === orgId)!;
  const spec: StructureSpec =
    orgN === NUVEM ? nuvemAgilStructure : litoralDadosStructure;
  const data = orgN === NUVEM ? NUVEM_METRICS : LITORAL_METRICS;
  const today = localDate(now, org.timezone);
  const currentWeekStart = weekOf(today, org.week_starts_on).starts_on;

  const weekId = (weeksAgo: number) => {
    const starts = addDays(currentWeekStart, -7 * weeksAgo);
    const p = db.org_periods.find(
      (x) =>
        x.organization_id === orgId &&
        x.period_type === "week" &&
        x.starts_on === starts,
    );
    if (!p)
      throw new Error(`Semana ausente nos períodos de demonstração: ${starts}`);
    return { id: p.id, ends_on: p.ends_on };
  };
  const deptId = (key: string) =>
    demoId(
      "department",
      orgN,
      spec.departments.findIndex((d) => d.key === key) + 1,
    );
  const teamId = (key: string) =>
    demoId("team", orgN, spec.teams.findIndex((t) => t.key === key) + 1);
  const personId = (key: string) => {
    const name = spec.people.find((p) => p.key === key)?.name;
    const row = db.org_people.find(
      (p) => p.organization_id === orgId && p.full_name === name,
    );
    if (!row) throw new Error(`Pessoa desconhecida: ${key}`);
    return row.id;
  };
  const subjectOf = (s: SubjectSpec | undefined): Subject => ({
    department_id: s?.department ? deptId(s.department) : null,
    team_id: s?.team ? teamId(s.team) : null,
    person_id: s?.person ? personId(s.person) : null,
  });

  // Definições e versões.
  let metricN = 0;
  let versionN = 0;
  const byKey = new Map<string, MetricDefinitionRow>();
  for (const m of data.metrics) {
    const id = demoId("metric", orgN, ++metricN);
    const createdAt = at(addDays(currentWeekStart, -7 * (HISTORY_WEEKS + 2)));
    const row: MetricDefinitionRow = {
      id,
      organization_id: orgId,
      key: m.key,
      name: m.name,
      description: m.description,
      unit: m.unit,
      currency: m.unit === "currency" ? "BRL" : null,
      decimals: m.decimals ?? 0,
      direction: m.direction,
      periodicity: "week",
      rollup: m.rollup,
      source_type: m.formula ? "formula" : "manual",
      formula: null,
      system_calculator: null,
      system_params: null,
      default_owner_user_id: null,
      version: 1,
      department_id: m.department ? deptId(m.department) : null,
      team_id: m.team ? teamId(m.team) : null,
      archived_at: null,
      created_at: createdAt,
      updated_at: createdAt,
    };
    byKey.set(m.key, row);
    db.metric_definitions.push(row);
  }
  for (const m of data.metrics) {
    const row = byKey.get(m.key)!;
    if (m.formula)
      row.formula = {
        op: m.formula.op,
        operands: m.formula.operands.map((k) => byKey.get(k)!.id),
        ...(m.formula.multiplier ? { multiplier: m.formula.multiplier } : {}),
      };
    const snapshot = (r: MetricDefinitionRow) => ({
      key: r.key,
      name: r.name,
      unit: r.unit,
      currency: r.currency,
      decimals: r.decimals,
      direction: r.direction,
      periodicity: r.periodicity,
      rollup: r.rollup,
      source_type: r.source_type,
      formula: r.formula,
    });
    if (m.versionedWeeksAgo) {
      // A primeira versão agregava pela média; a segunda passou a usar o último valor da semana.
      db.metric_definition_versions.push({
        id: demoId("metric_version", orgN, ++versionN),
        organization_id: orgId,
        metric_id: row.id,
        version: 1,
        snapshot: { ...snapshot(row), rollup: "avg" },
        created_by: MARINA.id,
        created_at: row.created_at,
      });
      const changedAt = at(addDays(currentWeekStart, -7 * m.versionedWeeksAgo));
      row.version = 2;
      row.updated_at = changedAt;
      db.metric_definition_versions.push({
        id: demoId("metric_version", orgN, ++versionN),
        organization_id: orgId,
        metric_id: row.id,
        version: 2,
        snapshot: snapshot(row),
        created_by: MARINA.id,
        created_at: changedAt,
      });
    } else {
      db.metric_definition_versions.push({
        id: demoId("metric_version", orgN, ++versionN),
        organization_id: orgId,
        metric_id: row.id,
        version: 1,
        snapshot: snapshot(row),
        created_by: MARINA.id,
        created_at: row.created_at,
      });
    }
  }

  // Painéis, linhas, metas e valores.
  let scorecardN = 0;
  let itemN = 0;
  let targetN = 0;
  let valueN = 0;
  const seen = new Set<string>();
  const valueKey = (metricId: string, s: Subject, periodId: string) =>
    [metricId, s.department_id, s.team_id, s.person_id, periodId].join("|");
  const values = new Map<string, MetricValueRow>();

  const pushValue = (
    metric: MetricDefinitionRow,
    s: Subject,
    weeksAgo: number,
    value: number,
    enteredBy: string | null,
  ) => {
    const week = weekId(weeksAgo);
    const mspec = data.metrics.find((x) => x.key === metric.key)!;
    const version =
      mspec.versionedWeeksAgo && weeksAgo > mspec.versionedWeeksAgo
        ? 1
        : metric.version;
    const row: MetricValueRow = {
      id: demoId("metric_value", orgN, ++valueN),
      organization_id: orgId,
      metric_id: metric.id,
      ...s,
      period_id: week.id,
      value,
      source: metric.source_type === "formula" ? "formula" : "manual",
      definition_version: version,
      entered_by: enteredBy,
      note: null,
      supersedes_id: null,
      correction_reason: null,
      is_current: true,
      created_at: at(addDays(week.ends_on, 2), 13),
    };
    db.metric_values.push(row);
    values.set(valueKey(metric.id, s, week.id), row);
    return row;
  };

  for (const sc of data.scorecards) {
    const scorecardId = demoId("scorecard", orgN, ++scorecardN);
    db.scorecards.push({
      id: scorecardId,
      organization_id: orgId,
      name: sc.name,
      team_id: sc.team ? teamId(sc.team) : null,
      archived_at: null,
      created_at: SEEDED_AT,
      updated_at: SEEDED_AT,
    });

    sc.lines.forEach((line, position) => {
      const metric = byKey.get(line.metric)!;
      const subject = subjectOf(line.subject);
      const owner = USER_BY_KEY[line.owner];
      db.scorecard_items.push({
        id: demoId("scorecard_item", orgN, ++itemN),
        organization_id: orgId,
        scorecard_id: scorecardId,
        metric_id: metric.id,
        ...subject,
        owner_user_id: owner,
        position: position + 1,
        created_at: SEEDED_AT,
        updated_at: SEEDED_AT,
      });

      // A mesma métrica e sujeito podem estar em dois painéis: metas e valores são do sujeito, não da linha.
      const lineKey = valueKey(metric.id, subject, "");
      if (seen.has(lineKey)) return;
      seen.add(lineKey);

      for (let w = HISTORY_WEEKS; w >= -TARGET_WEEKS_AHEAD; w--) {
        const week = weekId(w);
        db.metric_targets.push({
          id: demoId("metric_target", orgN, ++targetN),
          organization_id: orgId,
          metric_id: metric.id,
          ...subject,
          period_id: week.id,
          target_value: line.target,
          tolerance_pct: line.tolerance ?? 10,
          created_by: MARINA.id,
          created_at: SEEDED_AT,
          updated_at: SEEDED_AT,
        });
      }
      if (metric.source_type === "formula") return;

      const rand = prng(orgN * 1000 + itemN * 37);
      for (let w = HISTORY_WEEKS; w >= 1; w--) {
        const r = rand();
        if (line.missing?.includes(w)) continue;
        const raw =
          line.base +
          (line.trend ?? 0) * (HISTORY_WEEKS - w) +
          (r - 0.5) * 2 * line.noise;
        const value =
          metric.unit === "currency"
            ? Math.round(raw / 10) * 10
            : Math.max(0, Math.round(raw));
        const enteredBy = subject.person_id
          ? (db.org_people.find((p) => p.id === subject.person_id)?.user_id ??
            owner)
          : owner;
        pushValue(metric, subject, w, value, enteredBy);
      }
    });
  }

  // RN-EXE-010: um exemplo de correção, com o valor anterior preservado.
  if (data.correction) {
    const metric = byKey.get(data.correction.metric)!;
    const subject = subjectOf(data.correction.subject);
    const week = weekId(data.correction.weeksAgo);
    const current = values.get(valueKey(metric.id, subject, week.id))!;
    const original: MetricValueRow = {
      ...current,
      id: demoId("metric_value", orgN, ++valueN),
      value: data.correction.from,
      is_current: false,
      created_at: at(addDays(week.ends_on, 1), 18),
    };
    db.metric_values.splice(db.metric_values.indexOf(current), 0, original);
    current.supersedes_id = original.id;
    current.correction_reason = data.correction.reason;
  }

  // RN-EXE-012: fórmulas calculadas a partir dos operandos, semana a semana.
  for (const metric of byKey.values()) {
    if (!metric.formula) continue;
    const subjects = db.scorecard_items
      .filter((i) => i.metric_id === metric.id)
      .map(
        (i): Subject => ({
          department_id: i.department_id,
          team_id: i.team_id,
          person_id: i.person_id,
        }),
      );
    const unique = [
      ...new Map(subjects.map((s) => [valueKey(metric.id, s, ""), s])).values(),
    ];
    for (const s of unique) {
      for (let w = HISTORY_WEEKS; w >= 1; w--) {
        const week = weekId(w);
        const ops = metric.formula.operands.map(
          (id) => values.get(valueKey(id, s, week.id))?.value,
        );
        if (ops.some((v) => v === undefined)) continue;
        if (metric.formula.op === "ratio" && ops[1] === 0) continue;
        const v =
          Math.round(
            (ops[0]! / ops[1]!) * (metric.formula.multiplier ?? 1) * 10_000,
          ) / 10_000;
        pushValue(metric, s, w, v, null);
      }
    }
  }
}
