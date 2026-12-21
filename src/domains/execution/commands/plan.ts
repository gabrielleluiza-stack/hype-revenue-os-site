import { z } from "zod";

import { appendAudit } from "@/core/audit";
import { DomainError, parseInput, record, requirePermission } from "@/core/commands";
import { activeMembership, type AuthzContext } from "@/core/authorization";
import type { StrategicPlanContent, StrategicPlanRow, StrategicPlanVersionRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { MAX_PLAN_DIFFERENTIATORS, MAX_PLAN_ITEMS, MAX_PLAN_VALUES, type ExecutionTables } from "../types";

const text = (max: number) => z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().max(max, `Até ${max.toLocaleString("pt-BR")} caracteres.`)).optional().default("");
const optDate = z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.")])).optional().default("");
const lines = (v: string) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/**
 * Entrada do editor do rascunho: campos planos de formulário. Listas vêm uma por linha.
 * Valores: "Nome: o que significa" (o nome vai até os primeiros dois-pontos).
 */
export const planDraftSchema = z
  .object({
    purpose: text(1000),
    values: text(4000),
    niche: text(1000),
    long_term_goal_text: text(1000),
    long_term_goal_date: optDate,
    three_year_date: optDate,
    three_year_revenue: text(120),
    three_year_profit: text(120),
    three_year_measures: text(1000),
    three_year_items: text(6000),
    annual_date: optDate,
    annual_revenue: text(120),
    annual_profit: text(120),
    annual_measures: text(1000),
    annual_goal_ids: z.preprocess((v) => (v == null || v === "" ? [] : Array.isArray(v) ? v : [v]), z.array(z.uuid("Objetivo inválido."))).default([]),
    target_market: text(1000),
    differentiators: text(2000),
  })
  .superRefine((v, c) => {
    const vals = lines(v.values);
    if (vals.length > MAX_PLAN_VALUES) c.addIssue({ code: "custom", path: ["values"], message: `Até ${MAX_PLAN_VALUES} valores, um por linha.` });
    if (vals.some((l) => l.indexOf(":") < 1)) c.addIssue({ code: "custom", path: ["values"], message: "Escreva cada valor como “Nome: o que significa”." });
    if (lines(v.three_year_items).length > MAX_PLAN_ITEMS) c.addIssue({ code: "custom", path: ["three_year_items"], message: `Até ${MAX_PLAN_ITEMS} frases, uma por linha.` });
    if (lines(v.differentiators).length > MAX_PLAN_DIFFERENTIATORS) c.addIssue({ code: "custom", path: ["differentiators"], message: `Até ${MAX_PLAN_DIFFERENTIATORS} diferenciais, um por linha.` });
    if (v.long_term_goal_date && !v.long_term_goal_text) c.addIssue({ code: "custom", path: ["long_term_goal_text"], message: "Escreva a meta antes do prazo." });
  });

/** Converte a entrada do editor no conteúdo do plano (dicionário E2): seções vazias ficam de fora. */
export function toPlanContent(v: z.infer<typeof planDraftSchema>): StrategicPlanContent {
  const out: StrategicPlanContent = {};
  if (v.purpose) out.purpose = v.purpose;
  const values = lines(v.values).map((l) => {
    const i = l.indexOf(":");
    return { name: l.slice(0, i).trim(), description: l.slice(i + 1).trim() };
  });
  if (values.length) out.values = values;
  if (v.niche) out.niche = v.niche;
  if (v.long_term_goal_text) out.long_term_goal = { text: v.long_term_goal_text, ...(v.long_term_goal_date ? { target_date: v.long_term_goal_date } : {}) };
  const three = compact({ date: v.three_year_date, revenue: v.three_year_revenue, profit: v.three_year_profit, measures: v.three_year_measures });
  const items = lines(v.three_year_items);
  if (Object.keys(three).length || items.length) out.three_year_outlook = { ...three, ...(items.length ? { items } : {}) };
  const annual = compact({ date: v.annual_date, revenue: v.annual_revenue, profit: v.annual_profit, measures: v.annual_measures });
  const goalIds = [...new Set(v.annual_goal_ids)];
  if (Object.keys(annual).length || goalIds.length) out.annual_plan = { ...annual, ...(goalIds.length ? { goal_ids: goalIds } : {}) };
  if (v.target_market) out.target_market = v.target_market;
  const diffs = lines(v.differentiators);
  if (diffs.length) out.differentiators = diffs;
  return out;
}

function compact<T extends Record<string, string>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, x]) => x)) as Partial<T>;
}

export const isEmptyPlan = (c: StrategicPlanContent) => Object.keys(c).length === 0;

function stable(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])]));
  return v;
}

/** Comparação de conteúdo independente da ordem das chaves. */
export const samePlan = (a: StrategicPlanContent, b: StrategicPlanContent) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

function ensurePlan(tx: ExecutionTables, org: string, now: Date): StrategicPlanRow {
  let plan = tx.strategic_plans.find((p) => p.organization_id === org);
  if (!plan) {
    const stamp = now.toISOString();
    plan = { id: crypto.randomUUID(), organization_id: org, draft: {}, published_version: null, published_at: null, published_by: null, created_at: stamp, updated_at: stamp };
    tx.strategic_plans.push(plan);
  }
  return plan;
}

/** HU-EXE-14 / RN-EXE-060: salva o rascunho (único por organização). A versão publicada não muda. */
export function savePlanDraft(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.plan.manage");
  const v = parseInput(planDraftSchema, input);
  const org = ctx.organizationId;
  for (const id of v.annual_goal_ids)
    if (!tx.goals.some((g) => g.id === id && g.organization_id === org)) throw new DomainError("Confira os campos destacados.", { annual_goal_ids: "Objetivo não encontrado." });
  const isNew = !tx.strategic_plans.some((p) => p.organization_id === org);
  const plan = ensurePlan(tx, org, now);
  const before = isNew ? null : { draft: plan.draft };
  plan.draft = toPlanContent(v);
  plan.updated_at = now.toISOString();
  record(tx, ctx, { action: isNew ? "insert" : "update", table: "strategic_plans", id: plan.id, before, after: { draft: plan.draft }, event: EXECUTION_EVENTS.planDraftSaved, aggregate: "strategic_plans", payload: { plan_id: plan.id } }, now);
  return { id: plan.id };
}

/**
 * HU-EXE-14 / RN-EXE-060: publica o rascunho como versão N+1, imutável e com nota de mudança.
 * A versão N continua no histórico. Todos os membros ativos são notificados (`plan.published`).
 */
export function publishPlan(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; version: number } {
  requirePermission(ctx, "execution.plan.manage");
  const v = parseInput(z.object({ change_note: z.string("Escreva a nota de mudança.").trim().min(3, "Escreva a nota de mudança (3 caracteres ou mais).").max(2000, "Até 2.000 caracteres.") }), input);
  const org = ctx.organizationId;
  const plan = tx.strategic_plans.find((p) => p.organization_id === org);
  // [Hipótese] EX-09: não se publica um plano vazio.
  if (!plan || isEmptyPlan(plan.draft)) throw new DomainError("Preencha ao menos uma seção do rascunho antes de publicar.");
  const version = (plan.published_version ?? 0) + 1;
  const stamp = now.toISOString();
  const row: StrategicPlanVersionRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    plan_id: plan.id,
    version,
    content: structuredClone(plan.draft),
    published_by: ctx.userId,
    published_at: stamp,
    change_note: v.change_note,
  };
  tx.strategic_plan_versions.push(row);
  const before = { published_version: plan.published_version, published_at: plan.published_at, published_by: plan.published_by };
  Object.assign(plan, { published_version: version, published_at: stamp, published_by: ctx.userId, updated_at: stamp });
  appendAudit(tx, { organizationId: org, actorUserId: ctx.userId, action: "insert", tableName: "strategic_plan_versions", recordId: row.id, before: null, after: { plan_id: plan.id, version, change_note: row.change_note }, now });
  record(tx, ctx, { action: "update", table: "strategic_plans", id: plan.id, before, after: { published_version: version, published_at: stamp, published_by: ctx.userId }, event: EXECUTION_EVENTS.planPublished, aggregate: "strategic_plans", payload: { plan_id: plan.id, version } }, now);

  // No Supabase, o worker cria as notificações ao consumir `execution.plan.published`; aqui, na mesma escrita.
  const orgRow = tx.organizations.find((o) => o.id === org)!;
  const author = tx.profiles.find((p) => p.id === ctx.userId)?.full_name ?? "Alguém";
  for (const m of tx.organization_members.filter((x) => x.organization_id === org))
    if (activeMembership(tx, org, m.user_id, now))
      tx.notifications.push({
        id: crypto.randomUUID(), organization_id: org, recipient_user_id: m.user_id, type: "plan.published",
        title: `Plano Estratégico: versão ${version} publicada`,
        body: `${author}: ${v.change_note}`,
        link_path: `/app/${orgRow.slug}/execucao/plano`, entity_type: "strategic_plans", entity_id: plan.id, read_at: null, email_sent_at: null, created_at: stamp,
      });
  return { id: plan.id, version };
}
