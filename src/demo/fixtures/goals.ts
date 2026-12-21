import { addDays, addMonths, fiscalYearStart, localDate, quarterOf } from "@/core/calendar";

import type { DemoDatabase, GoalRow, StrategicPlanContent } from "../schema";
import { demoId } from "./ids";
import { NUVEM } from "./organizations";
import { MARINA, OTHER_MEMBERS, RAFAEL } from "./profiles";
import { nuvemAgilStructure } from "./structure";

/**
 * Objetivos e Plano Estratégico fictícios (E2, telas 8 e 9), com datas relativas a hoje.
 * Só a Nuvem Ágil tem dados; a Litoral Dados mostra os estados vazios.
 * Os textos do plano são escritos pela Hype (RN-EXE-062, D-11).
 */

const USER: Record<string, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  ...Object.fromEntries(Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id])),
};

type When = "quarter" | "year" | "previous";

type GoalSpec = {
  key: string;
  title: string;
  description?: string;
  type: GoalRow["goal_type"];
  parent?: string;
  owner: string;
  department?: string;
  team?: string;
  metric?: string;
  when: When;
  criteria?: string;
  status?: GoalRow["status"];
  reason?: string;
};

const NUVEM_GOALS: GoalSpec[] = [
  {
    key: "mrr",
    title: "Chegar a R$ 125 mil de receita recorrente mensal",
    description: "Objetivo da empresa no trimestre. O status vem do painel da empresa.",
    type: "result",
    owner: "marina",
    metric: "receita-recorrente-mensal",
    when: "quarter",
  },
  {
    key: "enterprise",
    title: "Ter o plano Enterprise com 5 clientes pagantes",
    type: "strategic",
    owner: "marina",
    when: "year",
    criteria: "Cinco contratos Enterprise assinados e faturados até o fim do ano, todos com login único ativo.",
  },
  {
    key: "ganhos",
    title: "Fechar 3 negócios por semana",
    type: "result",
    parent: "mrr",
    owner: "rafael",
    team: "fechamento",
    metric: "negocios-ganhos",
    when: "quarter",
  },
  {
    key: "churn",
    title: "Manter o churn mensal abaixo de 1,5%",
    type: "quality",
    parent: "mrr",
    owner: "helena",
    department: "cs",
    when: "quarter",
    criteria: "Churn mensal abaixo de 1,5% nos três meses do trimestre, medido no faturamento.",
  },
  {
    key: "leads",
    title: "Aceitar 60 leads por semana",
    type: "activity",
    parent: "ganhos",
    owner: "larissa",
    team: "prevendas",
    metric: "leads-aceitos",
    when: "quarter",
  },
  {
    key: "sso",
    title: "Entregar login único e trilha de auditoria",
    type: "activity",
    parent: "enterprise",
    owner: "andre",
    department: "prod",
    when: "year",
    criteria: "Login único e trilha de auditoria homologados com dois clientes Enterprise.",
  },
  {
    key: "indicacao",
    title: "Lançar o programa de indicação de clientes",
    type: "activity",
    parent: "enterprise",
    owner: "carolina",
    department: "mkt",
    when: "year",
    criteria: "Programa no ar e trazendo 20 indicações por mês.",
    status: "draft",
  },
  {
    key: "gateway",
    title: "Migrar toda a cobrança para o novo gateway",
    type: "result",
    owner: "fernando",
    department: "fin",
    when: "previous",
    criteria: "100% das assinaturas cobradas pelo novo gateway, sem falhas de cobrança.",
    status: "achieved",
    reason: "Migração concluída no prazo, com todas as assinaturas no novo gateway.",
  },
];

/** Prioridades do ciclo ativo ligadas a objetivos (por título). */
const PRIORITY_LINKS: Record<string, string> = {
  "Chegar a R$ 1,5 milhão de receita recorrente anual": "mrr",
  "Lançar o plano Enterprise com login único (SSO)": "sso",
  "Reduzir o ciclo de vendas para 45 dias": "ganhos",
  "Baixar o churn mensal para menos de 1,5%": "churn",
  "Gerar 300 leads qualificados no trimestre": "leads",
};

const at = (date: string, hour = 12) => `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;

export function addGoalsAndPlan(db: DemoDatabase, orgN: number, now: Date) {
  if (orgN !== NUVEM) return;
  const orgId = demoId("organization", orgN, 1);
  const org = db.organizations.find((o) => o.id === orgId)!;
  const spec = nuvemAgilStructure;
  const today = localDate(now, org.timezone);
  const fiscal = org.fiscal_year_start_month;
  const quarter = quarterOf(today, fiscal);
  const previous = quarterOf(addDays(quarter.starts_on, -1), fiscal);
  const fyStart = fiscalYearStart(today, fiscal);
  const fyEnd = addDays(addMonths(fyStart, 12), -1);
  const range: Record<When, { starts_on: string; ends_on: string }> = {
    quarter,
    year: { starts_on: fyStart, ends_on: fyEnd },
    previous,
  };
  const deptId = (key: string) => demoId("department", orgN, spec.departments.findIndex((d) => d.key === key) + 1);
  const teamId = (key: string) => demoId("team", orgN, spec.teams.findIndex((t) => t.key === key) + 1);
  const metricId = (key: string) => {
    const m = db.metric_definitions.find((x) => x.organization_id === orgId && x.key === key);
    if (!m) throw new Error(`Métrica desconhecida: ${key}`);
    return m.id;
  };

  const ids = new Map(NUVEM_GOALS.map((g, i) => [g.key, demoId("goal", orgN, i + 1)]));
  for (const g of NUVEM_GOALS) {
    const r = range[g.when];
    const created = at(addDays(r.starts_on, -7), 14);
    const closed = g.status && g.status !== "active" && g.status !== "draft" ? at(addDays(r.ends_on, 2), 15) : null;
    db.goals.push({
      id: ids.get(g.key)!,
      organization_id: orgId,
      title: g.title,
      description: g.description ?? null,
      goal_type: g.type,
      parent_goal_id: g.parent ? ids.get(g.parent)! : null,
      owner_user_id: USER[g.owner],
      department_id: g.department ? deptId(g.department) : null,
      team_id: g.team ? teamId(g.team) : null,
      metric_id: g.metric ? metricId(g.metric) : null,
      starts_on: r.starts_on,
      ends_on: r.ends_on,
      success_criteria: g.criteria ?? null,
      status: g.status ?? "active",
      status_reason: g.reason ?? null,
      closed_at: closed,
      closed_by: closed ? USER[g.owner] : null,
      created_by: MARINA.id,
      created_at: created,
      updated_at: closed ?? created,
    });
  }

  const activeCycle = db.execution_cycles.find((c) => c.organization_id === orgId && c.status === "active");
  for (const p of db.priorities)
    if (p.organization_id === orgId && p.cycle_id === activeCycle?.id && PRIORITY_LINKS[p.title]) p.goal_id = ids.get(PRIORITY_LINKS[p.title])!;

  // Plano Estratégico: versão 1 no início do ano, versão 2 antes do trimestre e um rascunho alterado.
  const v1: StrategicPlanContent = {
    purpose: "Ajudar empresas de software a vender com previsibilidade, sem depender de heróis.",
    values: [
      { name: "Cliente no centro", description: "Decidimos olhando o uso real do produto, não a opinião mais alta da sala." },
      { name: "Dono do resultado", description: "Quem assume um compromisso diz cedo quando ele está em risco." },
      { name: "Simples primeiro", description: "Preferimos a solução que o cliente entende sem treinamento." },
    ],
    niche: "Empresas de software B2B entre 20 e 200 pessoas, com venda consultiva.",
    long_term_goal: { text: "Ser a plataforma de gestão comercial mais usada por empresas de software no Brasil.", target_date: addMonths(fyStart, 12 * 9) },
    three_year_outlook: {
      date: addDays(addMonths(fyStart, 36), -1),
      revenue: "R$ 6 milhões de receita recorrente anual",
      profit: "15% de margem operacional",
      measures: "600 clientes ativos e churn mensal abaixo de 1%",
      items: [
        "Três planos (Essencial, Growth e Enterprise) com preço público.",
        "Integração nativa com os cinco ERPs mais usados pelos clientes.",
        "Time de 60 pessoas, com liderança formada dentro de casa.",
      ],
    },
    annual_plan: {
      date: fyEnd,
      revenue: "R$ 1,8 milhão de receita recorrente anual",
      profit: "Empatar o caixa operacional",
      measures: "250 clientes ativos",
      goal_ids: [ids.get("enterprise")!],
    },
    target_market: "Diretores comerciais e fundadores que ainda acompanham as vendas em planilha.",
    differentiators: ["Implantação em duas semanas, com acompanhamento.", "Suporte em português em até 2 horas úteis."],
  };
  const v2: StrategicPlanContent = {
    ...v1,
    annual_plan: { ...v1.annual_plan, goal_ids: [ids.get("mrr")!, ids.get("enterprise")!] },
    differentiators: [...v1.differentiators!, "Painéis prontos para o primeiro dia, sem consultoria de BI."],
  };
  const draft: StrategicPlanContent = {
    ...v2,
    values: [...v2.values!, { name: "Aprender em público", description: "Erros e aprendizados são registrados e compartilhados com o time." }],
    three_year_outlook: { ...v2.three_year_outlook, items: [...v2.three_year_outlook!.items!, "Operação própria na América Latina, começando pelo México."] },
  };
  const planId = demoId("strategic_plan", orgN, 1);
  const v1At = at(addDays(fyStart, 10), 15);
  const v2At = at(addDays(quarter.starts_on, -5), 15);
  db.strategic_plan_versions.push(
    { id: demoId("strategic_plan_version", orgN, 1), organization_id: orgId, plan_id: planId, version: 1, content: v1, published_by: MARINA.id, published_at: v1At, change_note: "Primeira versão, aprovada na reunião de planejamento anual." },
    { id: demoId("strategic_plan_version", orgN, 2), organization_id: orgId, plan_id: planId, version: 2, content: v2, published_by: MARINA.id, published_at: v2At, change_note: "Objetivo de receita do trimestre no plano do ano e um diferencial novo." },
  );
  db.strategic_plans.push({
    id: planId,
    organization_id: orgId,
    draft,
    published_version: 2,
    published_at: v2At,
    published_by: MARINA.id,
    created_at: at(fyStart, 15),
    updated_at: at(addDays(today, -2), 18),
  });
}
