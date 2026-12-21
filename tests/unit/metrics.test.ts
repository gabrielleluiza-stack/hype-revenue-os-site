import { describe, expect, it } from "vitest";

import { addDays } from "@/core/calendar";
import { run } from "@/core/commands";
import type { DemoDatabase } from "@/demo/schema";
import {
  createMetric,
  updateMetric,
} from "@/domains/metrics/commands/definitions";
import {
  addScorecardItem,
  createScorecard,
  removeScorecardItem,
} from "@/domains/metrics/commands/scorecards";
import { setTarget } from "@/domains/metrics/commands/targets";
import { enterValue } from "@/domains/metrics/commands/values";
import { formatMetricValue } from "@/domains/metrics/format";
import { metricCatalog, metricDetail } from "@/domains/metrics/queries/catalog";
import {
  cellDetail,
  missingLastWeek,
  scorecardGrid,
} from "@/domains/metrics/queries/scorecard";
import {
  currentValue,
  encodeSubject,
  orgToday,
  subjectOf,
  weekPeriods,
} from "@/domains/metrics/queries/shared";
import {
  evaluateFormula,
  formulaGraphCheck,
  valueStatus,
} from "@/domains/metrics/status";

import { NOW, ORG, USER, ctxFor, freshDb, person } from "./support/demo";

const metric = (
  db: DemoDatabase,
  key: string,
  org: keyof typeof ORG = "nuvem",
) =>
  db.metric_definitions.find(
    (m) => m.key === key && m.organization_id === ORG[org],
  )!;
const scorecard = (db: DemoDatabase, name: string) =>
  db.scorecards.find(
    (s) => s.name === name && s.organization_id === ORG.nuvem,
  )!;
const item = (
  db: DemoDatabase,
  scorecardName: string,
  key: string,
  personName?: string,
) => {
  const sc = scorecard(db, scorecardName);
  const m = metric(db, key);
  const pid = personName ? person(db, personName).id : null;
  return db.scorecard_items.find(
    (i) =>
      i.scorecard_id === sc.id &&
      i.metric_id === m.id &&
      (pid === null || i.person_id === pid),
  )!;
};
/** Semana `n` semanas antes da corrente (0 = corrente). */
const week = (db: DemoDatabase, n: number) => {
  const { currentWeekStart } = orgToday(db, ORG.nuvem, NOW);
  return weekPeriods(db, ORG.nuvem).find(
    (w) => w.starts_on === addDays(currentWeekStart, -7 * n),
  )!;
};
const exec = <T extends object>(fn: () => T) => run(fn);

describe("status diante da meta (RN-EXE-013, RN-EXE-014)", () => {
  const target = { target_value: 100, tolerance_pct: 10 };

  it("RN-EXE-013: quanto maior, melhor: atinge, fica na faixa de tolerância ou além", () => {
    expect(valueStatus(100, target, "higher_is_better")).toBe("on_track");
    expect(valueStatus(120, target, "higher_is_better")).toBe("on_track");
    expect(valueStatus(90, target, "higher_is_better")).toBe("at_risk");
    expect(valueStatus(89.9, target, "higher_is_better")).toBe("off_track");
  });

  it("RN-EXE-013: quanto menor, melhor: o lado da faixa se inverte", () => {
    expect(valueStatus(100, target, "lower_is_better")).toBe("on_track");
    expect(valueStatus(80, target, "lower_is_better")).toBe("on_track");
    expect(valueStatus(110, target, "lower_is_better")).toBe("at_risk");
    expect(valueStatus(111, target, "lower_is_better")).toBe("off_track");
  });

  it("RN-EXE-013: sem valor e com meta, no_data", () => {
    expect(valueStatus(null, target, "higher_is_better")).toBe("no_data");
  });

  it("RN-EXE-014: sem meta, o valor aparece sem status (o sistema não inventa meta)", () => {
    expect(valueStatus(42, null, "higher_is_better")).toBeNull();
    const db = freshDb();
    const m = metric(db, "leads-aceitos");
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    const w = week(db, 2);
    db.metric_targets = db.metric_targets.filter(
      (t) => !(t.metric_id === m.id && t.period_id === w.id),
    );
    const cell = cellDetail(db, ctxFor(db, "marina"), it.id, w.id, NOW)!;
    expect(cell.current).not.toBeNull();
    expect(cell.target).toBeNull();
    expect(cell.status).toBeNull();
  });
});

describe("fórmulas (RN-EXE-012, HU-EXE-03)", () => {
  it("RN-EXE-012: divisão por zero ou operando ausente gera valor ausente, nunca zero", () => {
    expect(
      evaluateFormula(
        { op: "ratio", operands: ["a", "b"], multiplier: 100 },
        [3, 12],
      ),
    ).toBe(25);
    expect(
      evaluateFormula(
        { op: "ratio", operands: ["a", "b"], multiplier: 100 },
        [3, 0],
      ),
    ).toBeNull();
    expect(
      evaluateFormula({ op: "sum", operands: ["a", "b"] }, [3, null]),
    ).toBeNull();
    expect(
      evaluateFormula({ op: "difference", operands: ["a", "b"] }, [10, 4]),
    ).toBe(6);
    expect(
      evaluateFormula({ op: "product", operands: ["a", "b"] }, [2, 4]),
    ).toBe(8);
  });

  it("HU-EXE-03 / RN-EXE-012: oportunidades da semana = 0 deixa a taxa de conversão sem valor e no_data", () => {
    const db = freshDb();
    const w = week(db, 1);
    const taxa = item(db, "Painel de Fechamento", "taxa-de-conversao");
    const opp = item(db, "Painel de Fechamento", "oportunidades-trabalhadas");
    expect(
      currentValue(db, taxa.metric_id, subjectOf(taxa), w.id),
    ).toBeDefined();

    const r = exec(() =>
      enterValue(
        db,
        ctxFor(db, "rafael"),
        {
          item_id: opp.id,
          period_id: w.id,
          value: "0",
          reason: "Semana sem oportunidades encerradas.",
        },
        NOW,
      ),
    );
    expect(r.ok).toBe(true);
    expect(
      currentValue(db, taxa.metric_id, subjectOf(taxa), w.id),
    ).toBeUndefined();
    expect(
      cellDetail(db, ctxFor(db, "rafael"), taxa.id, w.id, NOW)!.status,
    ).toBe("no_data");
  });

  it("RN-EXE-012: mudar um operando recalcula a fórmula no mesmo período e sujeito, preservando o valor anterior", () => {
    const db = freshDb();
    const w = week(db, 1);
    const taxa = item(db, "Painel de Fechamento", "taxa-de-conversao");
    const ganhos = item(db, "Painel de Fechamento", "negocios-ganhos");
    const opp = currentValue(
      db,
      metric(db, "oportunidades-trabalhadas").id,
      subjectOf(taxa),
      w.id,
    )!.value;
    const before = currentValue(db, taxa.metric_id, subjectOf(taxa), w.id)!;
    const newGanhos =
      currentValue(db, ganhos.metric_id, subjectOf(ganhos), w.id)!.value + 1;

    const r = exec(() =>
      enterValue(
        db,
        ctxFor(db, "rafael"),
        {
          item_id: ganhos.id,
          period_id: w.id,
          value: String(newGanhos),
          reason: "Contrato assinado na sexta à noite.",
        },
        NOW,
      ),
    );
    expect(r).toMatchObject({ ok: true, recalculated: 1 });
    const after = currentValue(db, taxa.metric_id, subjectOf(taxa), w.id)!;
    expect(after.value).toBeCloseTo((newGanhos / opp) * 100, 3);
    expect(after.source).toBe("formula");
    expect(after.entered_by).toBeNull();
    expect(after.supersedes_id).toBe(before.id);
    expect(db.metric_values.find((v) => v.id === before.id)!.is_current).toBe(
      false,
    );
  });

  it("HU-EXE-03: fórmula que depende dela mesma, direta ou indiretamente, recebe formula_cycle", () => {
    expect(formulaGraphCheck("a", ["a"], new Map()).cycle).toBe(true);
    expect(
      formulaGraphCheck(
        "a",
        ["b"],
        new Map([
          ["b", ["c"]],
          ["c", ["a"]],
        ]),
      ).cycle,
    ).toBe(true);
    expect(formulaGraphCheck("a", ["b"], new Map([["b", ["c"]]]))).toEqual({
      cycle: false,
      depth: 2,
    });

    const db = freshDb();
    const ganhos = metric(db, "negocios-ganhos");
    const r = exec(() =>
      updateMetric(
        db,
        ctxFor(db, "marina"),
        {
          metric_id: ganhos.id,
          name: ganhos.name,
          unit: "count",
          direction: "higher_is_better",
          rollup: "sum",
          source_type: "formula",
          formula_op: "product",
          operand_a: metric(db, "taxa-de-conversao").id,
          operand_b: metric(db, "oportunidades-trabalhadas").id,
        },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("formula_cycle");
  });

  it("HU-EXE-03: fonte system na E2 recebe not_available_yet", () => {
    const db = freshDb();
    const r = exec(() =>
      createMetric(
        db,
        ctxFor(db, "marina"),
        {
          name: "MRR do CRM",
          unit: "currency",
          direction: "higher_is_better",
          rollup: "last",
          source_type: "system",
        },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("not_available_yet");
    expect(db.metric_definitions.some((m) => m.name === "MRR do CRM")).toBe(
      false,
    );
  });

  it("HU-EXE-03: cria métrica de fórmula, com chave única e versão 1 registrada, auditoria e evento", () => {
    const db = freshDb();
    const audits = db.audit_log.length;
    const r = exec(() =>
      createMetric(
        db,
        ctxFor(db, "marina"),
        {
          name: "Leads aceitos",
          unit: "number",
          decimals: "1",
          direction: "higher_is_better",
          rollup: "avg",
          source_type: "formula",
          formula_op: "ratio",
          operand_a: metric(db, "reunioes-agendadas").id,
          operand_b: metric(db, "leads-aceitos").id,
          multiplier: "100",
        },
        NOW,
      ),
    );
    expect(r.ok).toBe(true);
    const created = db.metric_definitions.find((m) => r.ok && m.id === r.id)!;
    expect(created.key).toBe("leads-aceitos-2");
    expect(created.formula).toMatchObject({ op: "ratio", multiplier: 100 });
    expect(
      db.metric_definition_versions.filter((v) => v.metric_id === created.id),
    ).toHaveLength(1);
    expect(db.audit_log.length).toBe(audits + 1);
    expect(db.outbox_events.at(-1)!.event_type).toBe(
      "metrics.definition.created",
    );
  });

  it("HU-EXE-03: gestão de departamento não cria métrica da empresa inteira nem de outro departamento", () => {
    const db = freshDb();
    const base = {
      name: "Indicador novo",
      unit: "count",
      direction: "higher_is_better",
      rollup: "sum",
      source_type: "manual",
    };
    expect(
      exec(() => createMetric(db, ctxFor(db, "rafael"), base, NOW)).ok,
    ).toBe(false);
    const cs = db.departments.find(
      (d) => d.name === "Sucesso do Cliente" && d.organization_id === ORG.nuvem,
    )!;
    expect(
      exec(() =>
        createMetric(
          db,
          ctxFor(db, "rafael"),
          { ...base, department_id: cs.id },
          NOW,
        ),
      ).ok,
    ).toBe(false);
    const com = db.departments.find(
      (d) => d.name === "Comercial" && d.organization_id === ORG.nuvem,
    )!;
    expect(
      exec(() =>
        createMetric(
          db,
          ctxFor(db, "rafael"),
          { ...base, department_id: com.id },
          NOW,
        ),
      ).ok,
    ).toBe(true);
    expect(
      exec(() =>
        createMetric(db, ctxFor(db, "bianca"), { ...base, name: "Outro" }, NOW),
      ).ok,
    ).toBe(false);
  });
});

describe("versões da definição (RN-EXE-016)", () => {
  it("RN-EXE-016: mudar a agregação cria nova versão; valores antigos mantêm a original; o painel marca a quebra", () => {
    const db = freshDb();
    const leads = metric(db, "leads-aceitos");
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    const input = {
      metric_id: leads.id,
      name: leads.name,
      description: leads.description,
      unit: leads.unit,
      direction: leads.direction,
      rollup: "avg",
      source_type: "manual",
      team_id: leads.team_id,
    };
    const r = exec(() => updateMetric(db, ctxFor(db, "marina"), input, NOW));
    expect(r).toMatchObject({ ok: true, version: 2, versioned: true });
    expect(
      db.metric_definition_versions
        .filter((v) => v.metric_id === leads.id)
        .map((v) => v.version)
        .sort(),
    ).toEqual([1, 2]);
    expect(
      db.metric_values
        .filter((v) => v.metric_id === leads.id)
        .every((v) => v.definition_version === 1),
    ).toBe(true);

    const w = week(db, 0);
    expect(
      exec(() =>
        enterValue(
          db,
          ctxFor(db, "rafael"),
          { item_id: it.id, period_id: w.id, value: "15" },
          NOW,
        ),
      ).ok,
    ).toBe(true);
    expect(
      currentValue(db, leads.id, subjectOf(it), w.id)!.definition_version,
    ).toBe(2);
    const row = scorecardGrid(
      db,
      ctxFor(db, "rafael"),
      { scorecardId: it.scorecard_id },
      NOW,
    ).rows.find((x) => x.itemId === it.id)!;
    expect(row.cells.at(-1)!.versionBreak).toBe(true);
  });

  it("RN-EXE-016: mudar só o nome ou a descrição não cria versão", () => {
    const db = freshDb();
    const leads = metric(db, "leads-aceitos");
    const r = exec(() =>
      updateMetric(
        db,
        ctxFor(db, "marina"),
        {
          metric_id: leads.id,
          name: "Leads qualificados",
          unit: leads.unit,
          direction: leads.direction,
          rollup: leads.rollup,
          source_type: "manual",
          team_id: leads.team_id,
        },
        NOW,
      ),
    );
    expect(r).toMatchObject({ ok: true, version: 1, versioned: false });
  });

  it("RN-EXE-016: os dados de demonstração trazem uma métrica com a série quebrada (versão 2)", () => {
    const db = freshDb();
    const tickets = metric(db, "tickets-abertos");
    expect(tickets.version).toBe(2);
    const versions = new Set(
      db.metric_values
        .filter((v) => v.metric_id === tickets.id)
        .map((v) => v.definition_version),
    );
    expect([...versions].sort()).toEqual([1, 2]);
  });
});

describe("lançar e corrigir (RN-EXE-010, RN-EXE-011, HU-EXE-05)", () => {
  it("RN-EXE-010: corrigir 12 para 15 com motivo deixa 15 vigente, 12 com is_current = false e as duas no histórico", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Bianca Lemos",
    );
    const w = week(db, 1);
    const ctx = ctxFor(db, "bianca");
    // Garante o cenário da história: valor vigente de 12.
    const original = currentValue(db, it.metric_id, subjectOf(it), w.id)!;
    original.value = 12;

    const r = exec(() =>
      enterValue(
        db,
        ctx,
        {
          item_id: it.id,
          period_id: w.id,
          value: "15",
          reason: "Somei as reuniões remarcadas.",
        },
        NOW,
      ),
    );
    expect(r).toMatchObject({ ok: true, corrected: true });
    const values = db.metric_values.filter(
      (v) =>
        v.metric_id === it.metric_id &&
        v.period_id === w.id &&
        v.person_id === it.person_id,
    );
    expect(values.filter((v) => v.is_current)).toHaveLength(1);
    expect(values.find((v) => v.is_current)!).toMatchObject({
      value: 15,
      supersedes_id: original.id,
      correction_reason: "Somei as reuniões remarcadas.",
    });
    expect(values.find((v) => v.id === original.id)!).toMatchObject({
      value: 12,
      is_current: false,
    });
    const cell = cellDetail(db, ctx, it.id, w.id, NOW)!;
    expect(cell.history.map((h) => h.value)).toEqual([15, 12]);
    expect(db.outbox_events.at(-1)!.event_type).toBe("metrics.value.recorded");
  });

  it("RN-EXE-010: correção sem motivo é erro de validação e nada é gravado", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Bianca Lemos",
    );
    const w = week(db, 1);
    const count = db.metric_values.length;
    const r = exec(() =>
      enterValue(
        db,
        ctxFor(db, "bianca"),
        { item_id: it.id, period_id: w.id, value: "99" },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fieldErrors?.reason).toBeDefined();
    expect(db.metric_values.length).toBe(count);
  });

  it("RN-EXE-011: membro não lança 6 semanas atrás; lança 4 semanas atrás", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Bianca Lemos",
    );
    const ctx = ctxFor(db, "bianca");
    const six = exec(() =>
      enterValue(
        db,
        ctx,
        {
          item_id: it.id,
          period_id: week(db, 6).id,
          value: "20",
          reason: "Ajuste",
        },
        NOW,
      ),
    );
    expect(six.ok).toBe(false);
    if (!six.ok) expect(six.error).toContain("RN-EXE-011");
    const four = exec(() =>
      enterValue(
        db,
        ctx,
        {
          item_id: it.id,
          period_id: week(db, 4).id,
          value: "20",
          reason: "Ajuste do mês",
        },
        NOW,
      ),
    );
    expect(four.ok).toBe(true);
  });

  it("RN-EXE-011: com escopo org, lança mais atrás, mas só com motivo", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Diego Martins",
    );
    const ctx = ctxFor(db, "marina");
    const w = week(db, 8);
    const noReason = exec(() =>
      enterValue(
        db,
        ctx,
        { item_id: it.id, period_id: w.id, value: "21" },
        NOW,
      ),
    );
    expect(noReason.ok).toBe(false);
    if (!noReason.ok) expect(noReason.fieldErrors?.reason).toBeDefined();
    expect(
      exec(() =>
        enterValue(
          db,
          ctx,
          {
            item_id: it.id,
            period_id: w.id,
            value: "21",
            reason: "Planilha antiga conferida.",
          },
          NOW,
        ),
      ).ok,
    ).toBe(true);
    // Gestão de departamento não tem escopo org: não lança tão atrás.
    expect(
      exec(() =>
        enterValue(
          db,
          ctxFor(db, "rafael"),
          {
            item_id: it.id,
            period_id: week(db, 9).id,
            value: "21",
            reason: "Planilha",
          },
          NOW,
        ),
      ).ok,
    ).toBe(false);
  });

  it("RN-EXE-011: semanas futuras não recebem valor", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Bianca Lemos",
    );
    const next = weekPeriods(db, ORG.nuvem).find(
      (w) => w.starts_on > week(db, 0).starts_on,
    )!;
    expect(
      exec(() =>
        enterValue(
          db,
          ctxFor(db, "marina"),
          { item_id: it.id, period_id: next.id, value: "3" },
          NOW,
        ),
      ).ok,
    ).toBe(false);
  });

  it("HU-EXE-05: com escopo own, lançar a métrica de outro membro é negado", () => {
    const db = freshDb();
    const diego = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Diego Martins",
    );
    const r = exec(() =>
      enterValue(
        db,
        ctxFor(db, "bianca"),
        { item_id: diego.id, period_id: week(db, 1).id, value: "9" },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
    // A célula aparece para leitura (escopo team), sem a ação de lançar.
    const cell = cellDetail(
      db,
      ctxFor(db, "bianca"),
      diego.id,
      week(db, 1).id,
      NOW,
    )!;
    expect(cell.canEnter).toBe(false);
  });

  it("HU-EXE-05: métrica de fórmula não aceita lançamento manual", () => {
    const db = freshDb();
    const taxa = item(db, "Painel de Fechamento", "taxa-de-conversao");
    expect(
      exec(() =>
        enterValue(
          db,
          ctxFor(db, "marina"),
          { item_id: taxa.id, period_id: week(db, 1).id, value: "30" },
          NOW,
        ),
      ).ok,
    ).toBe(false);
  });

  it("HU-EXE-05: aceita número digitado em pt-BR", () => {
    const db = freshDb();
    const it = item(db, "Painel da empresa", "receita-recorrente-mensal");
    const w = week(db, 0);
    expect(
      exec(() =>
        enterValue(
          db,
          ctxFor(db, "marina"),
          { item_id: it.id, period_id: w.id, value: "126.430,50" },
          NOW,
        ),
      ).ok,
    ).toBe(true);
    expect(currentValue(db, it.metric_id, subjectOf(it), w.id)!.value).toBe(
      126430.5,
    );
  });
});

describe("metas (HU-EXE-03)", () => {
  it("HU-EXE-03: define a meta semanal num intervalo, substituindo a existente, e o status passa a usá-la", () => {
    const db = freshDb();
    const it = item(
      db,
      "Painel de Pré-vendas",
      "reunioes-agendadas",
      "Bianca Lemos",
    );
    const from = week(db, 2);
    const to = weekPeriods(db, ORG.nuvem).find(
      (w) => w.starts_on === addDays(week(db, 0).starts_on, 14),
    )!;
    const r = exec(() =>
      setTarget(
        db,
        ctxFor(db, "rafael"),
        {
          metric_id: it.metric_id,
          subject: encodeSubject(it),
          from_period_id: from.id,
          to_period_id: to.id,
          target_value: "1",
          tolerance_pct: "0",
        },
        NOW,
      ),
    );
    expect(r).toMatchObject({ ok: true, weeks: 5 });
    const targets = db.metric_targets.filter(
      (t) =>
        t.metric_id === it.metric_id &&
        t.person_id === it.person_id &&
        t.period_id === from.id,
    );
    expect(targets).toHaveLength(1);
    expect(targets[0].target_value).toBe(1);
    expect(
      cellDetail(db, ctxFor(db, "rafael"), it.id, week(db, 1).id, NOW)!.status,
    ).toBe("on_track");
  });

  it("HU-EXE-03: colaborador não define metas; gestão não define meta fora do escopo", () => {
    const db = freshDb();
    const m = metric(db, "clientes-ativos");
    const input = {
      metric_id: m.id,
      subject: "company",
      from_period_id: week(db, 0).id,
      to_period_id: week(db, 0).id,
      target_value: "300",
    };
    expect(exec(() => setTarget(db, ctxFor(db, "bianca"), input, NOW)).ok).toBe(
      false,
    );
    expect(exec(() => setTarget(db, ctxFor(db, "rafael"), input, NOW)).ok).toBe(
      false,
    );
    expect(exec(() => setTarget(db, ctxFor(db, "marina"), input, NOW)).ok).toBe(
      true,
    );
  });
});

describe("painel semanal (HU-EXE-04, tela 3)", () => {
  it("HU-EXE-04: o 26º item do painel é recusado pelo limite", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const sc = exec(() =>
      createScorecard(db, ctx, { name: "Painel cheio" }, NOW),
    );
    if (!sc.ok) throw new Error(sc.error);
    const people = db.org_people.filter(
      (p) =>
        p.organization_id === ORG.nuvem && p.employment_status !== "terminated",
    );
    const m = metric(db, "reunioes-agendadas");
    for (let i = 0; i < 25; i++) {
      const r = exec(() =>
        addScorecardItem(
          db,
          ctx,
          {
            scorecard_id: sc.id,
            metric_id: m.id,
            subject: `person:${people[i].id}`,
            owner_user_id: USER.marina,
          },
          NOW,
        ),
      );
      expect(r.ok).toBe(true);
    }
    const r = exec(() =>
      addScorecardItem(
        db,
        ctx,
        {
          scorecard_id: sc.id,
          metric_id: m.id,
          subject: `person:${people[25].id}`,
          owner_user_id: USER.marina,
        },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("25");
  });

  it("HU-EXE-04: dono de linha fora do escopo do gestor é recusado; dentro do escopo, aceito", () => {
    const db = freshDb();
    const sc = scorecard(db, "Painel de Pré-vendas");
    const m = metric(db, "leads-aceitos");
    const helenaUser = db.org_people.find(
      (p) => p.full_name === "Helena Vasconcelos",
    )!.user_id!;
    const bianca = person(db, "Bianca Lemos");
    const outside = exec(() =>
      addScorecardItem(
        db,
        ctxFor(db, "rafael"),
        {
          scorecard_id: sc.id,
          metric_id: m.id,
          subject: `person:${bianca.id}`,
          owner_user_id: helenaUser,
        },
        NOW,
      ),
    );
    expect(outside.ok).toBe(false);
    if (!outside.ok) expect(outside.fieldErrors?.owner_user_id).toBeDefined();
    const inside = exec(() =>
      addScorecardItem(
        db,
        ctxFor(db, "rafael"),
        {
          scorecard_id: sc.id,
          metric_id: m.id,
          subject: `person:${bianca.id}`,
          owner_user_id: USER.bianca,
        },
        NOW,
      ),
    );
    expect(inside.ok).toBe(true);
    // A mesma métrica e sujeito não entram duas vezes no painel.
    const dup = exec(() =>
      addScorecardItem(
        db,
        ctxFor(db, "rafael"),
        {
          scorecard_id: sc.id,
          metric_id: m.id,
          subject: `person:${bianca.id}`,
          owner_user_id: USER.bianca,
        },
        NOW,
      ),
    );
    expect(dup.ok).toBe(false);
  });

  it("HU-EXE-04: retirar uma linha mantém valores e metas do sujeito", () => {
    const db = freshDb();
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    const values = db.metric_values.length;
    expect(
      exec(() =>
        removeScorecardItem(db, ctxFor(db, "rafael"), { item_id: it.id }, NOW),
      ).ok,
    ).toBe(true);
    expect(db.scorecard_items.some((i) => i.id === it.id)).toBe(false);
    expect(db.metric_values.length).toBe(values);
    expect(
      exec(() =>
        removeScorecardItem(
          db,
          ctxFor(db, "bianca"),
          {
            item_id: item(
              db,
              "Painel de Pré-vendas",
              "reunioes-agendadas",
              "Bianca Lemos",
            ).id,
          },
          NOW,
        ),
      ).ok,
    ).toBe(false);
  });

  it("tela 3: grade de 13 semanas terminando na corrente, com status por célula", () => {
    const db = freshDb();
    const grid = scorecardGrid(db, ctxFor(db, "marina"), {}, NOW);
    expect(grid.scorecard!.name).toBe("Painel da empresa");
    expect(grid.weeks).toHaveLength(13);
    expect(grid.weeks.at(-1)!.current).toBe(true);
    const tickets = grid.rows.find((r) => r.metric.key === "tickets-abertos")!;
    expect(tickets.cells.at(-2)!.status).toBe("no_data");
    expect(tickets.cells.at(-1)!.status).toBeNull();
    expect(
      grid.rows.every((r) =>
        r.cells.slice(0, 11).every((c) => c.status !== null),
      ),
    ).toBe(true);
  });

  it("tela 3: colaboradora vê o painel da própria equipe e não o da empresa; lança só a própria linha", () => {
    const db = freshDb();
    const grid = scorecardGrid(db, ctxFor(db, "bianca"), {}, NOW);
    expect(grid.scorecards.map((s) => s.name)).toEqual([
      "Painel de Pré-vendas",
    ]);
    const own = grid.rows.find((r) => r.subject.label === "Bianca Lemos")!;
    const other = grid.rows.find((r) => r.subject.label === "Diego Martins")!;
    expect(own.cells.at(-1)!.canEnter).toBe(true);
    expect(other.cells.every((c) => !c.canEnter)).toBe(true);
    expect(grid.canManage).toBe(false);
  });

  it("isolamento: outra organização não lê a célula (a rota responde 404)", () => {
    const db = freshDb();
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    expect(
      cellDetail(
        db,
        ctxFor(db, "roberta", "litoral"),
        it.id,
        week(db, 1).id,
        NOW,
      ),
    ).toBeNull();
    expect(
      metricDetail(db, ctxFor(db, "roberta", "litoral"), it.metric_id, NOW),
    ).toBeNull();
    const r = exec(() =>
      enterValue(
        db,
        ctxFor(db, "marina", "litoral"),
        { item_id: it.id, period_id: week(db, 1).id, value: "1" },
        NOW,
      ),
    );
    expect(r.ok).toBe(false);
  });

  it("catálogo: consultor externo lê, mas não cria", () => {
    const db = freshDb();
    const cat = metricCatalog(db, ctxFor(db, "paulo"))!;
    expect(cat.metrics.length).toBe(9);
    expect(cat.canCreate).toBe(false);
  });
});

describe("dono da linha lança o valor dela (D-17, era MT-01)", () => {
  it("D-17: com escopo own, a dona da linha da equipe lança e corrige o valor dessa linha", () => {
    const db = freshDb();
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    expect(it.owner_user_id).toBe(USER.larissa);
    const ctx = ctxFor(db, "larissa");
    const w = week(db, 0);
    expect(
      exec(() => enterValue(db, ctx, { item_id: it.id, period_id: w.id, value: "58" }, NOW)).ok,
    ).toBe(true);
    expect(
      exec(() =>
        enterValue(db, ctx, { item_id: it.id, period_id: w.id, value: "61", reason: "Faltou um lote." }, NOW),
      ).ok,
    ).toBe(true);
    const row = scorecardGrid(db, ctx, { scorecardId: it.scorecard_id }, NOW).rows.find((r) => r.itemId === it.id)!;
    expect(row.cells.at(-1)!.canEnter).toBe(true);
  });

  it("D-17: sem ser dona, a mesma linha continua negada com escopo own; a janela da RN-EXE-011 segue valendo", () => {
    const db = freshDb();
    const it = item(db, "Painel de Pré-vendas", "leads-aceitos");
    expect(exec(() => enterValue(db, ctxFor(db, "bianca"), { item_id: it.id, period_id: week(db, 0).id, value: "1" }, NOW)).ok).toBe(false);
    const old = exec(() => enterValue(db, ctxFor(db, "larissa"), { item_id: it.id, period_id: week(db, 6).id, value: "1", reason: "Ajuste" }, NOW));
    expect(old.ok).toBe(false);
  });
});

describe("lembrete de valores (RN-EXE-015)", () => {
  it("RN-EXE-015: lista o dono de cada linha sem valor da semana anterior, sem fórmulas", () => {
    const db = freshDb();
    const missing = missingLastWeek(db, ORG.nuvem, NOW);
    const keys = missing
      .map((m) => db.metric_definitions.find((d) => d.id === m.metricId)!.key)
      .sort();
    expect(keys).toEqual(["reunioes-agendadas", "tickets-abertos"]);
    expect(
      missing.find(
        (m) =>
          db.metric_definitions.find((d) => d.id === m.metricId)!.key ===
          "tickets-abertos",
      )!.ownerUserId,
    ).toBe(
      db.org_people.find((p) => p.full_name === "Helena Vasconcelos")!.user_id,
    );
    expect(missing.every((m) => m.periodId === week(db, 1).id)).toBe(true);
  });
});

describe("formatação", () => {
  it("exibe moeda, percentual e quantidade em pt-BR", () => {
    expect(
      formatMetricValue(
        { unit: "currency", currency: "BRL", decimals: 0 },
        125000,
      ),
    ).toMatch(/R\$\s?125\.000/);
    expect(
      formatMetricValue({ unit: "percent", currency: null, decimals: 1 }, 37.5),
    ).toBe("37,5%");
    expect(
      formatMetricValue({ unit: "count", currency: null, decimals: 0 }, null),
    ).toBe("—");
  });
});
