import { authorize, can, type AuthzContext } from "@/core/authorization";
import type { StrategicPlanContent, StrategicPlanVersionRow } from "@/demo/schema";

import { goalRef } from "../commands/goals";
import { samePlan } from "../commands/plan";
import { PLAN_SECTIONS, type ExecutionTables, type PlanSectionKey } from "../types";
import { memberName } from "./priorities";

type Db = Readonly<ExecutionTables>;

const brDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

/** Linhas de leitura de uma seção (mesmo formato na leitura e na comparação de versões). */
export function planSectionLines(c: StrategicPlanContent, key: PlanSectionKey, goalTitle: (id: string) => string | null): string[] {
  switch (key) {
    case "purpose":
    case "niche":
    case "target_market":
      return c[key] ? [c[key]] : [];
    case "values":
      return (c.values ?? []).map((v) => `${v.name}: ${v.description}`);
    case "long_term_goal":
      return c.long_term_goal ? [c.long_term_goal.text, ...(c.long_term_goal.target_date ? [`Prazo: ${brDate(c.long_term_goal.target_date)}`] : [])] : [];
    case "three_year_outlook":
    case "annual_plan": {
      const s = c[key];
      if (!s) return [];
      const out: string[] = [];
      if (s.date) out.push(`Data: ${brDate(s.date)}`);
      if (s.revenue) out.push(`Receita: ${s.revenue}`);
      if (s.profit) out.push(`Lucro: ${s.profit}`);
      if (s.measures) out.push(`Medidas: ${s.measures}`);
      if (key === "three_year_outlook") out.push(...(c.three_year_outlook?.items ?? []).map((i) => `• ${i}`));
      else
        for (const id of c.annual_plan?.goal_ids ?? []) {
          const t = goalTitle(id);
          out.push(`Objetivo: ${t ?? "objetivo fora do seu escopo"}`);
        }
      return out;
    }
    case "differentiators":
      return c.differentiators ?? [];
  }
}

/** Campos do editor a partir do conteúdo (inverso de `toPlanContent`). */
export function planFormValues(c: StrategicPlanContent) {
  return {
    purpose: c.purpose ?? "",
    values: (c.values ?? []).map((v) => `${v.name}: ${v.description}`).join("\n"),
    niche: c.niche ?? "",
    long_term_goal_text: c.long_term_goal?.text ?? "",
    long_term_goal_date: c.long_term_goal?.target_date ?? "",
    three_year_date: c.three_year_outlook?.date ?? "",
    three_year_revenue: c.three_year_outlook?.revenue ?? "",
    three_year_profit: c.three_year_outlook?.profit ?? "",
    three_year_measures: c.three_year_outlook?.measures ?? "",
    three_year_items: (c.three_year_outlook?.items ?? []).join("\n"),
    annual_date: c.annual_plan?.date ?? "",
    annual_revenue: c.annual_plan?.revenue ?? "",
    annual_profit: c.annual_plan?.profit ?? "",
    annual_measures: c.annual_plan?.measures ?? "",
    annual_goal_ids: c.annual_plan?.goal_ids ?? [],
    target_market: c.target_market ?? "",
    differentiators: (c.differentiators ?? []).join("\n"),
  };
}

function goalTitleFn(db: Db, ctx: AuthzContext) {
  return (id: string) => {
    const g = db.goals.find((x) => x.id === id && x.organization_id === ctx.organizationId);
    return g && authorize(ctx, "execution.goal.read", goalRef(g)) ? g.title : null;
  };
}

const sectionsOf = (c: StrategicPlanContent, title: (id: string) => string | null) =>
  PLAN_SECTIONS.map((s) => ({ key: s.key, label: s.label, lines: planSectionLines(c, s.key, title) }));

const versionInfo = (db: Db, v: StrategicPlanVersionRow) => ({
  version: v.version,
  publishedAt: v.published_at,
  publishedByName: memberName(db, v.published_by),
  changeNote: v.change_note,
});

const versionsOf = (db: Db, org: string) =>
  db.strategic_plan_versions.filter((v) => v.organization_id === org).sort((a, b) => b.version - a.version);

/**
 * Tela 9. RN-EXE-061: todos os membros leem a versão publicada; o rascunho só vem com
 * `execution.plan.manage`. null sem `execution.plan.read` (a tela mostra a mensagem de módulo).
 */
export function planView(db: Db, ctx: AuthzContext, opts: { version?: number } = {}) {
  if (!can(ctx, "execution.plan.read")) return null;
  const org = ctx.organizationId;
  const plan = db.strategic_plans.find((p) => p.organization_id === org) ?? null;
  const versions = versionsOf(db, org);
  const title = goalTitleFn(db, ctx);
  const current = versions.find((v) => v.version === plan?.published_version) ?? null;
  const shown = opts.version !== undefined ? (versions.find((v) => v.version === opts.version) ?? null) : current;
  const canManage = can(ctx, "execution.plan.manage");
  return {
    published: shown ? { ...versionInfo(db, shown), current: shown.version === current?.version, sections: sectionsOf(shown.content, title) } : null,
    versionMissing: opts.version !== undefined && !shown,
    currentVersion: current?.version ?? null,
    versions: versions.map((v) => versionInfo(db, v)),
    canManage,
    draft:
      canManage && plan
        ? {
            updatedAt: plan.updated_at,
            empty: Object.keys(plan.draft).length === 0,
            changed: !current || !samePlan(plan.draft, current.content),
          }
        : null,
  };
}

/** Editor do rascunho (RN-EXE-061). null sem `execution.plan.manage`: a rota responde 404. */
export function planEditor(db: Db, ctx: AuthzContext) {
  if (!can(ctx, "execution.plan.manage")) return null;
  const org = ctx.organizationId;
  const plan = db.strategic_plans.find((p) => p.organization_id === org) ?? null;
  const current = versionsOf(db, org).find((v) => v.version === plan?.published_version) ?? null;
  const draft = plan?.draft ?? {};
  const goals = db.goals
    .filter((g) => g.organization_id === org && (g.status === "active" || g.status === "draft" || draft.annual_plan?.goal_ids?.includes(g.id)) && authorize(ctx, "execution.goal.read", goalRef(g)))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))
    .map((g) => ({ value: g.id, label: g.title }));
  return {
    values: planFormValues(draft),
    goals,
    currentVersion: current?.version ?? null,
    empty: Object.keys(draft).length === 0,
    changed: !current || !samePlan(draft, current.content),
    updatedAt: plan?.updated_at ?? null,
  };
}

/** Comparação entre duas versões publicadas (ou uma versão e o rascunho, para quem gerencia). */
export function planCompare(db: Db, ctx: AuthzContext, from: number, to: number | "draft") {
  if (!can(ctx, "execution.plan.read")) return null;
  const org = ctx.organizationId;
  const versions = versionsOf(db, org);
  const a = versions.find((v) => v.version === from);
  if (!a) return null;
  let bContent: StrategicPlanContent;
  let bLabel: string;
  if (to === "draft") {
    const plan = db.strategic_plans.find((p) => p.organization_id === org);
    if (!can(ctx, "execution.plan.manage") || !plan) return null;
    bContent = plan.draft;
    bLabel = "Rascunho";
  } else {
    const b = versions.find((v) => v.version === to);
    if (!b) return null;
    bContent = b.content;
    bLabel = `Versão ${b.version}`;
  }
  const title = goalTitleFn(db, ctx);
  const sections = PLAN_SECTIONS.map((s) => {
    const before = planSectionLines(a.content, s.key, title);
    const after = planSectionLines(bContent, s.key, title);
    return {
      key: s.key,
      label: s.label,
      changed: JSON.stringify(before) !== JSON.stringify(after),
      removed: before.filter((l) => !after.includes(l)),
      added: after.filter((l) => !before.includes(l)),
      kept: after.filter((l) => before.includes(l)),
    };
  });
  return { fromLabel: `Versão ${a.version}`, toLabel: bLabel, sections, versions: versions.map((v) => v.version) };
}
