import { describe, expect, it } from "vitest";

import { run } from "@/core/commands";
import type { DemoDatabase } from "@/demo/schema";
import { activateGoal, closeGoal, linkPriority, reopenGoal, saveGoal } from "@/domains/execution/commands/goals";
import { publishPlan, savePlanDraft } from "@/domains/execution/commands/plan";
import { commandCenter } from "@/domains/execution/queries/command-center";
import { goalDetail, goalFormOptions, goalsTree } from "@/domains/execution/queries/goals";
import { planCompare, planEditor, planFormValues, planView } from "@/domains/execution/queries/plan";
import { PLAN_SECTIONS } from "@/domains/execution/types";
import { goalProgress } from "@/domains/metrics/queries/progress";

import { NOW, ORG, USER, ctxFor, freshDb } from "./support/demo";

const exec = <T extends object>(fn: () => T) => run(fn);
const goal = (db: DemoDatabase, title: string) => db.goals.find((g) => g.title === title && g.organization_id === ORG.nuvem)!;
const MRR_GOAL = "Chegar a R$ 125 mil de receita recorrente mensal";
const GANHOS_GOAL = "Fechar 3 negócios por semana";
const LEADS_GOAL = "Aceitar 60 leads por semana";
const CHURN_GOAL = "Manter o churn mensal abaixo de 1,5%";

const goalInput = (db: DemoDatabase, extra: Record<string, string> = {}) => ({
  title: "Objetivo de teste",
  goal_type: "activity",
  owner_user_id: USER.marina,
  unit: "",
  starts_on: "2026-10-01",
  ends_on: "2026-12-31",
  success_criteria: "Critério de teste.",
  ...extra,
});

describe("objetivos (HU-EXE-13)", () => {
  it("HU-EXE-13: tornar o pai filho do próprio filho dá goal_cycle", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const parent = goal(db, MRR_GOAL);
    const child = goal(db, GANHOS_GOAL);
    expect(child.parent_goal_id).toBe(parent.id);
    const r = exec(() => saveGoal(db, ctx, goalInput(db, { goal_id: parent.id, title: parent.title, parent_goal_id: child.id, metric_id: parent.metric_id!, goal_type: "result", success_criteria: "" }), NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toMatch(/^goal_cycle/);
      expect(r.fieldErrors?.parent_goal_id).toBeTruthy();
    }
    // O neto também não pode virar pai.
    const grandchild = goal(db, LEADS_GOAL);
    const r2 = exec(() => saveGoal(db, ctx, goalInput(db, { goal_id: parent.id, title: parent.title, parent_goal_id: grandchild.id, metric_id: parent.metric_id!, goal_type: "result" }), NOW));
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error).toMatch(/^goal_cycle/);
    expect(goal(db, MRR_GOAL).parent_goal_id).toBeNull();
  });

  it("HU-EXE-13: a árvore vai até 5 níveis", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    // mrr → ganhos → leads já são 3 níveis; mais 2 chegam a 5, o sexto é recusado.
    let parent = goal(db, LEADS_GOAL).id;
    for (const n of [4, 5]) {
      const r = exec(() => saveGoal(db, ctx, goalInput(db, { title: `Nível ${n}`, parent_goal_id: parent }), NOW));
      expect(r.ok).toBe(true);
      if (r.ok) parent = r.id;
    }
    const six = exec(() => saveGoal(db, ctx, goalInput(db, { title: "Nível 6", parent_goal_id: parent }), NOW));
    expect(six.ok).toBe(false);
    if (!six.ok) expect(six.fieldErrors?.parent_goal_id).toMatch(/5 níveis/);
  });

  it("HU-EXE-13: sem métrica, o critério de sucesso é obrigatório; o fim vem depois do início", () => {
    const db = freshDb();
    const r = exec(() => saveGoal(db, ctxFor(db, "marina"), goalInput(db, { success_criteria: "", ends_on: "2026-09-01" }), NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.fieldErrors?.success_criteria).toBeTruthy();
      expect(r.fieldErrors?.ends_on).toBeTruthy();
    }
  });

  it("HU-EXE-13: cria objetivo de área ligado a uma métrica, com auditoria e evento", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const fechamento = db.teams.find((t) => t.name === "Fechamento")!;
    const metric = db.metric_definitions.find((m) => m.organization_id === ORG.nuvem && m.key === "propostas-enviadas")!;
    const r = exec(() => saveGoal(db, ctx, goalInput(db, { title: "Enviar 12 propostas por semana", goal_type: "activity", unit: `t:${fechamento.id}`, metric_id: metric.id, success_criteria: "", parent_goal_id: goal(db, GANHOS_GOAL).id, activate: "on" }), NOW));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const g = db.goals.find((x) => x.id === r.id)!;
    expect(g).toMatchObject({ team_id: fechamento.id, department_id: null, metric_id: metric.id, status: "active", created_by: USER.marina });
    expect(db.audit_log.some((a) => a.table_name === "goals" && a.record_id === g.id)).toBe(true);
    expect(db.outbox_events.some((e) => e.aggregate_id === g.id && e.event_type === "execution.goal.updated")).toBe(true);
  });

  it("HU-EXE-13: membro cria objetivo próprio, mas não para outra pessoa; gestor não cria da empresa", () => {
    const db = freshDb();
    const bianca = ctxFor(db, "bianca");
    expect(exec(() => saveGoal(db, bianca, goalInput(db, { owner_user_id: USER.bianca }), NOW)).ok).toBe(true);
    const other = exec(() => saveGoal(db, bianca, goalInput(db, { owner_user_id: USER.rafael }), NOW));
    expect(other.ok).toBe(false);
    const opts = goalFormOptions(db, bianca, {}, NOW)!;
    expect(opts.owners.map((o) => o.value)).toEqual([USER.bianca]);

    const rafael = ctxFor(db, "rafael");
    const company = exec(() => saveGoal(db, rafael, goalInput(db, { owner_user_id: USER.rafael }), NOW));
    expect(company.ok).toBe(false);
    const comercial = db.departments.find((d) => d.name === "Comercial")!;
    expect(exec(() => saveGoal(db, rafael, goalInput(db, { owner_user_id: USER.rafael, unit: `d:${comercial.id}` }), NOW)).ok).toBe(true);
  });

  it("HU-EXE-13: um objetivo fora do escopo de alteração não é editado nem aparece no formulário", () => {
    const db = freshDb();
    const bianca = ctxFor(db, "bianca");
    const mrr = goal(db, MRR_GOAL);
    expect(goalFormOptions(db, bianca, { goalId: mrr.id }, NOW)).toBeNull();
    const r = exec(() => saveGoal(db, bianca, goalInput(db, { goal_id: mrr.id, owner_user_id: USER.bianca }), NOW));
    expect(r.ok).toBe(false);
    expect(goalDetail(db, bianca, mrr.id)!.canManage).toBe(false);
  });

  it("HU-EXE-13: a árvore mostra pais e filhos, e o detalhe lista as prioridades ligadas", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const tree = goalsTree(db, ctx);
    const mrr = tree.roots.find((n) => n.title === MRR_GOAL)!;
    expect(mrr.children.map((c) => c.title)).toEqual(expect.arrayContaining([GANHOS_GOAL, CHURN_GOAL]));
    expect(mrr.children.find((c) => c.title === GANHOS_GOAL)!.children.map((c) => c.title)).toEqual([LEADS_GOAL]);
    const detail = goalDetail(db, ctx, goal(db, MRR_GOAL).id)!;
    expect(detail.priorities.map((p) => p.title)).toContain("Chegar a R$ 1,5 milhão de receita recorrente anual");
    expect(goalDetail(db, ctxFor(db, "roberta", "litoral"), goal(db, MRR_GOAL).id)).toBeNull();
  });

  it("HU-EXE-13: ligar e desligar prioridade exige alterar a prioridade", () => {
    const db = freshDb();
    const g = goal(db, GANHOS_GOAL);
    const p = db.priorities.find((x) => x.title === "Contratar duas pessoas para o time de Fechamento")!;
    const bianca = exec(() => linkPriority(db, ctxFor(db, "bianca"), { goal_id: g.id, priority_id: p.id }, NOW));
    expect(bianca.ok).toBe(false);
    const ok = exec(() => linkPriority(db, ctxFor(db, "marina"), { goal_id: g.id, priority_id: p.id }, NOW));
    expect(ok.ok).toBe(true);
    expect(db.priorities.find((x) => x.id === p.id)!.goal_id).toBe(g.id);
    exec(() => linkPriority(db, ctxFor(db, "marina"), { goal_id: g.id, priority_id: p.id, unlink: "1" }, NOW));
    expect(db.priorities.find((x) => x.id === p.id)!.goal_id).toBeNull();
  });
});

describe("status de objetivos (RN-EXE-027)", () => {
  /** Grava meta e valor da semana que contém o fim do objetivo (o período final). */
  function finalWeek(db: DemoDatabase, endsOn: string) {
    return db.org_periods.find((p) => p.organization_id === ORG.nuvem && p.period_type === "week" && p.starts_on <= endsOn && p.ends_on >= endsOn)!;
  }
  function setFinal(db: DemoDatabase, metricId: string, endsOn: string, target: number, value: number) {
    const week = finalWeek(db, endsOn);
    const subject = { department_id: null, team_id: null, person_id: null };
    const t = db.metric_targets.find((x) => x.metric_id === metricId && x.period_id === week.id && !x.team_id && !x.department_id && !x.person_id);
    if (t) t.target_value = target;
    else db.metric_targets.push({ id: crypto.randomUUID(), organization_id: ORG.nuvem, metric_id: metricId, period_id: week.id, ...subject, target_value: target, tolerance_pct: 5, created_by: USER.marina, created_at: NOW.toISOString(), updated_at: NOW.toISOString() });
    db.metric_values.push({ id: crypto.randomUUID(), organization_id: ORG.nuvem, metric_id: metricId, period_id: week.id, ...subject, value, source: "manual", definition_version: 1, entered_by: USER.marina, note: null, supersedes_id: null, correction_reason: null, is_current: true, created_at: NOW.toISOString() });
  }

  it("RN-EXE-027 / HU-EXE-13: com métrica e meta atingida no período final, o status derivado é on_track até o fechamento manual", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const g = goal(db, MRR_GOAL);
    setFinal(db, g.metric_id!, g.ends_on, 125_000, 126_500);
    const progress = goalProgress(db, ctx, { metricId: g.metric_id!, subject: { department_id: null, team_id: null, person_id: null }, endsOn: g.ends_on })!;
    expect(progress.status).toBe("on_track");
    expect(progress.finalTarget).toBe(progress.target);
    // O status derivado não fecha o objetivo: continua ativo até a decisão humana.
    expect(goal(db, MRR_GOAL).status).toBe("active");
  });

  it("RN-EXE-027: abaixo da faixa de tolerância no período final, o status derivado é off_track", () => {
    const db = freshDb();
    const g = goal(db, MRR_GOAL);
    setFinal(db, g.metric_id!, g.ends_on, 125_000, 100_000);
    expect(goalProgress(db, ctxFor(db, "marina"), { metricId: g.metric_id!, subject: { department_id: null, team_id: null, person_id: null }, endsOn: g.ends_on })!.status).toBe("off_track");
  });

  it("RN-EXE-027: sem permissão de ler os valores do sujeito, o objetivo aparece sem números", () => {
    const db = freshDb();
    const g = goal(db, MRR_GOAL);
    const p = goalProgress(db, ctxFor(db, "bianca"), { metricId: g.metric_id!, subject: { department_id: null, team_id: null, person_id: null }, endsOn: g.ends_on });
    // Membro lê valores só da própria equipe (metrics.value.read: team): o objetivo da empresa aparece sem números.
    expect(p).toMatchObject({ restricted: true, value: null, target: null, status: null });
    const leads = goal(db, LEADS_GOAL);
    const own = goalProgress(db, ctxFor(db, "bianca"), { metricId: leads.metric_id!, subject: { department_id: null, team_id: leads.team_id, person_id: null }, endsOn: leads.ends_on })!;
    expect(own.restricted).toBe(false);
    expect(own.value).not.toBeNull();
  });

  it("RN-EXE-027: sem métrica, só fecha por decisão humana com status_reason", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const g = goal(db, CHURN_GOAL);
    const noReason = exec(() => closeGoal(db, ctx, { goal_id: g.id, status: "achieved", status_reason: "" }, NOW));
    expect(noReason.ok).toBe(false);
    if (!noReason.ok) expect(noReason.fieldErrors?.status_reason).toBeTruthy();
    const ok = exec(() => closeGoal(db, ctx, { goal_id: g.id, status: "not_achieved", status_reason: "Churn de novembro ficou em 1,8%." }, NOW));
    expect(ok.ok).toBe(true);
    const closed = goal(db, CHURN_GOAL);
    expect(closed).toMatchObject({ status: "not_achieved", status_reason: "Churn de novembro ficou em 1,8%.", closed_by: USER.marina });
    expect(db.outbox_events.some((e) => e.event_type === "execution.goal.status_changed" && e.aggregate_id === g.id)).toBe(true);
    // Fechado → ativo exige motivo.
    expect(exec(() => reopenGoal(db, ctx, { goal_id: g.id, reason: "" }, NOW)).ok).toBe(false);
    expect(exec(() => reopenGoal(db, ctx, { goal_id: g.id, reason: "Revisamos a medição do churn." }, NOW)).ok).toBe(true);
    expect(goal(db, CHURN_GOAL)).toMatchObject({ status: "active", closed_at: null, status_reason: null });
  });

  it("RN-EXE-027: ativar um rascunho exige métrica ou critério; só um rascunho é ativado", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const draft = goal(db, "Lançar o programa de indicação de clientes");
    expect(draft.status).toBe("draft");
    expect(exec(() => activateGoal(db, ctx, { goal_id: draft.id }, NOW)).ok).toBe(true);
    const again = exec(() => activateGoal(db, ctx, { goal_id: draft.id }, NOW));
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error).toMatch(/invalid_transition/);
  });
});

describe("Plano Estratégico (HU-EXE-14)", () => {
  const draftInput = (db: DemoDatabase, extra: Record<string, unknown> = {}) => {
    const plan = db.strategic_plans.find((p) => p.organization_id === ORG.nuvem)!;
    return { ...planFormValues(plan.draft), ...extra };
  };

  it("HU-EXE-14 / RN-EXE-060: rascunho alterado publicado com nota vira a versão N+1, todos são notificados e a N continua no histórico", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const before = planView(db, ctx)!;
    expect(before.currentVersion).toBe(2);
    expect(before.draft?.changed).toBe(true);
    const v2Content = structuredClone(db.strategic_plan_versions.find((v) => v.version === 2)!.content);

    expect(exec(() => savePlanDraft(db, ctx, draftInput(db, { purpose: "Dar previsibilidade às vendas de empresas de software." }), NOW)).ok).toBe(true);
    const members = db.organization_members.filter((m) => m.organization_id === ORG.nuvem && m.status === "active").length;
    const notifBefore = db.notifications.length;
    const r = exec(() => publishPlan(db, ctx, { change_note: "Propósito reescrito depois do planejamento." }, NOW));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.version).toBe(3);
    const after = planView(db, ctx)!;
    expect(after.currentVersion).toBe(3);
    expect(after.versions.map((v) => v.version)).toEqual([3, 2, 1]);
    expect(after.published!.sections.find((s) => s.key === "purpose")!.lines).toEqual(["Dar previsibilidade às vendas de empresas de software."]);
    expect(after.draft?.changed).toBe(false);
    const notes = db.notifications.slice(notifBefore);
    expect(notes).toHaveLength(members);
    expect(notes.every((n) => n.type === "plan.published")).toBe(true);
    expect(notes.map((n) => n.recipient_user_id)).toContain(USER.bianca);
    expect(db.outbox_events.some((e) => e.event_type === "execution.plan.published")).toBe(true);
    // A versão 2 continua consultável e sem mudança.
    expect(planView(db, ctx, { version: 2 })!.published!.version).toBe(2);
    expect(db.strategic_plan_versions.find((v) => v.version === 2)!.content).toEqual(v2Content);
  });

  it("HU-EXE-14 / RN-EXE-061: membro não abre o rascunho e vê apenas a versão publicada", () => {
    const db = freshDb();
    const bianca = ctxFor(db, "bianca");
    expect(planEditor(db, bianca)).toBeNull();
    const view = planView(db, bianca)!;
    expect(view.draft).toBeNull();
    expect(view.canManage).toBe(false);
    expect(view.published!.version).toBe(2);
    expect(planCompare(db, bianca, 2, "draft")).toBeNull();
    const save = exec(() => savePlanDraft(db, bianca, draftInput(db), NOW));
    expect(save.ok).toBe(false);
    const pub = exec(() => publishPlan(db, bianca, { change_note: "Tentativa" }, NOW));
    expect(pub.ok).toBe(false);
  });

  it("RN-EXE-060: publicar exige nota de mudança e só há uma versão vigente", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const noNote = exec(() => publishPlan(db, ctx, { change_note: " " }, NOW));
    expect(noNote.ok).toBe(false);
    if (!noNote.ok) expect(noNote.fieldErrors?.change_note).toBeTruthy();
    exec(() => publishPlan(db, ctx, { change_note: "Valor novo." }, NOW));
    const plan = db.strategic_plans.filter((p) => p.organization_id === ORG.nuvem);
    expect(plan).toHaveLength(1);
    expect(plan[0].published_version).toBe(3);
  });

  it("RN-EXE-060: o rascunho respeita os limites do dicionário (até 7 valores, 15 frases, 5 diferenciais)", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("\n");
    const r = exec(() => savePlanDraft(db, ctx, draftInput(db, { values: many(8, (i) => `Valor ${i}: descrição`), three_year_items: many(16, (i) => `Frase ${i}`), differentiators: many(6, (i) => `Diferencial ${i}`) }), NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fieldErrors ?? {})).toEqual(expect.arrayContaining(["values", "three_year_items", "differentiators"]));
  });

  it("RN-EXE-060: comparar versões mostra o que entrou e o que saiu por seção", () => {
    const db = freshDb();
    const cmp = planCompare(db, ctxFor(db, "marina"), 1, 2)!;
    const diffs = cmp.sections.find((s) => s.key === "differentiators")!;
    expect(diffs.changed).toBe(true);
    expect(diffs.added).toEqual(["Painéis prontos para o primeiro dia, sem consultoria de BI."]);
    expect(cmp.sections.find((s) => s.key === "purpose")!.changed).toBe(false);
  });

  it("RN-EXE-062: cada seção traz um exemplo escrito pela Hype, e a Litoral começa sem plano", () => {
    for (const s of PLAN_SECTIONS) expect(s.example.length).toBeGreaterThan(20);
    expect(new Set(PLAN_SECTIONS.map((s) => s.label)).size).toBe(PLAN_SECTIONS.length);
    const db = freshDb();
    const view = planView(db, ctxFor(db, "roberta", "litoral"))!;
    expect(view.published).toBeNull();
    expect(view.versions).toEqual([]);
  });
});

describe("Command Center (tela 12)", () => {
  it("Command Center: prioridades da empresa por status, issues por equipe e tarefas vencidas por pessoa, no escopo de quem vê", () => {
    const db = freshDb();
    const cc = commandCenter(db, ctxFor(db, "marina"), NOW);
    expect(cc.cycle).not.toBeNull();
    expect(cc.companyPriorityCount).toBeGreaterThan(0);
    expect(cc.prioritiesByStatus.flatMap((g) => g.items).every((p) => typeof p.title === "string")).toBe(true);
    expect(cc.issuesByTeam.length).toBeGreaterThan(0);
    expect(cc.plan?.version).toBe(2);
    expect(cc.setup.every((s) => s.done)).toBe(true);
    expect(cc.companyGoals.map((g) => g.title)).toContain(MRR_GOAL);

    const bianca = commandCenter(db, ctxFor(db, "bianca"), NOW);
    const allTeams = new Set(cc.issuesByTeam.map((t) => t.teamName));
    expect(bianca.issuesByTeam.every((t) => allTeams.has(t.teamName))).toBe(true);
    expect(bianca.overdueTotal).toBeLessThanOrEqual(cc.overdueTotal);
  });

  it("Command Center: organização nova recebe a orientação de configuração inicial", () => {
    const db = freshDb();
    const cc = commandCenter(db, ctxFor(db, "roberta", "litoral"), NOW);
    const pending = cc.setup.filter((s) => !s.done).map((s) => s.key);
    expect(pending).toEqual(expect.arrayContaining(["goals", "plan"]));
  });
});
