import { addDays, cycleName, daysBetween, generatePeriods, localDate, quarterOf } from "@/core/calendar";

import type { DemoDatabase, PriorityLevel, PriorityRow, PriorityStatus } from "../schema";
import { SEEDED_AT, demoId } from "./ids";
import { LITORAL, NUVEM } from "./organizations";
import { litoralDadosStructure, nuvemAgilStructure, type DemoUserKey, type StructureSpec } from "./structure";
import { BIANCA, MARINA, OTHER_MEMBERS, RAFAEL } from "./profiles";

/**
 * Execução fictícia (E2): períodos, ciclos e prioridades, com datas relativas a hoje.
 * Os textos são da Hype e falam de empresas de software (D-03, D-11).
 */
const USER: Record<DemoUserKey, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  bianca: BIANCA.id,
  ...(Object.fromEntries(Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id])) as Record<keyof typeof OTHER_MEMBERS, string>),
};

type PrioritySpec = {
  title: string;
  success: string;
  owner: DemoUserKey;
  level: PriorityLevel;
  department?: string;
  team?: string;
  status: PriorityStatus;
  /** Dias desde a última atualização (RN-EXE-022 destaca a partir de 8). */
  staleDays?: number;
  closeNote?: string;
  milestones?: { title: string; dayOfCycle: number; done?: boolean }[];
  offTrackNote?: string;
};

const NUVEM_CURRENT: PrioritySpec[] = [
  {
    title: "Chegar a R$ 1,5 milhão de receita recorrente anual",
    success: "Receita recorrente anual de pelo menos R$ 1,5 milhão no último dia do trimestre, medida no faturamento.",
    owner: "marina",
    level: "company",
    status: "on_track",
    milestones: [
      { title: "Renovar os 10 maiores contratos", dayOfCycle: 30, done: true },
      { title: "Reajuste anual aplicado em toda a base", dayOfCycle: 60, done: true },
      { title: "Fechar 8 contratos novos do plano Growth", dayOfCycle: 85 },
    ],
  },
  {
    title: "Lançar o plano Enterprise com login único (SSO)",
    success: "Plano Enterprise à venda no site, com SSO funcionando em 2 clientes piloto.",
    owner: "andre",
    level: "company",
    status: "off_track",
    offTrackNote: "O provedor de identidade do segundo piloto atrasou a homologação. Precisamos decidir se lançamos com um piloto só.",
    milestones: [
      { title: "SSO homologado no primeiro piloto", dayOfCycle: 40, done: true },
      { title: "SSO homologado no segundo piloto", dayOfCycle: 70 },
      { title: "Página de preços com o plano Enterprise", dayOfCycle: 85 },
    ],
  },
  {
    title: "Contratar duas pessoas para o time de Fechamento",
    success: "Duas pessoas contratadas, com início confirmado até o fim do trimestre.",
    owner: "marina",
    level: "company",
    status: "on_track",
  },
  {
    title: "Reduzir o ciclo de vendas para 45 dias",
    success: "Mediana do ciclo de vendas dos negócios ganhos no trimestre igual ou menor que 45 dias.",
    owner: "rafael",
    level: "department",
    department: "com",
    status: "on_track",
    milestones: [
      { title: "Novo roteiro de demonstração em uso", dayOfCycle: 20, done: true },
      { title: "Proposta padrão com aprovação em 24h", dayOfCycle: 50, done: true },
    ],
  },
  {
    title: "Baixar o churn mensal para menos de 1,5%",
    success: "Churn de receita mensal abaixo de 1,5% nos dois últimos meses do trimestre.",
    owner: "helena",
    level: "department",
    department: "cs",
    status: "off_track",
    offTrackNote: "Dois clientes médios cancelaram por falta de integração com ERP. Depende da prioridade de Produto.",
  },
  {
    title: "Entregar a integração com os três ERPs mais pedidos",
    success: "Integrações publicadas e usadas por pelo menos 15 clientes.",
    owner: "andre",
    level: "department",
    department: "prod",
    status: "on_track",
  },
  {
    title: "Gerar 300 leads qualificados no trimestre",
    success: "300 leads aceitos por Pré-vendas no trimestre, com origem registrada.",
    owner: "carolina",
    level: "department",
    department: "mkt",
    status: "on_track",
    staleDays: 10,
  },
  {
    title: "Fechar o mês contábil em 5 dias úteis",
    success: "Fechamento dos dois últimos meses do trimestre entregue até o 5º dia útil.",
    owner: "fernando",
    level: "department",
    department: "fin",
    status: "on_track",
  },
  {
    title: "Padronizar a qualificação de leads",
    success: "Critérios de qualificação escritos, aplicados por todo o time e revisados com Marketing.",
    owner: "larissa",
    level: "team",
    team: "prevendas",
    status: "on_track",
  },
  {
    title: "Montar a biblioteca de casos de sucesso",
    success: "6 casos publicados, com números aprovados pelos clientes.",
    owner: "thiago",
    level: "team",
    team: "fechamento",
    status: "done",
    closeNote: "6 casos publicados e em uso nas propostas.",
  },
  {
    title: "Agendar 60 reuniões qualificadas",
    success: "60 reuniões realizadas com leads dentro do perfil de cliente ideal.",
    owner: "bianca",
    level: "individual",
    team: "prevendas",
    status: "on_track",
    staleDays: 9,
  },
];

const NUVEM_PREVIOUS: (PrioritySpec & { copyToCurrent?: boolean })[] = [
  { title: "Migrar a cobrança para o novo gateway", success: "100% das assinaturas cobradas pelo novo gateway.", owner: "fernando", level: "department", department: "fin", status: "done", closeNote: "Migração concluída sem falhas de cobrança." },
  { title: "Publicar a nova página de preços", success: "Página no ar e testada com 20 visitantes.", owner: "carolina", level: "department", department: "mkt", status: "done", closeNote: "Página publicada e com teste de usabilidade feito." },
  { title: "Implantar a pesquisa de satisfação trimestral", success: "Pesquisa enviada a 100% dos clientes ativos.", owner: "helena", level: "department", department: "cs", status: "not_done", closeNote: "Ferramenta escolhida, mas o envio ficou para o próximo trimestre.", copyToCurrent: true },
  { title: "Abrir um escritório em São Paulo", success: "Contrato de locação assinado.", owner: "marina", level: "company", status: "canceled", closeNote: "Decidimos manter o trabalho remoto." },
];

const LITORAL_CURRENT: PrioritySpec[] = [
  { title: "Fechar os primeiros 20 clientes pagantes", success: "20 contratos assinados e com a primeira fatura paga.", owner: "marina", level: "company", status: "on_track" },
  { title: "Montar a rotina comercial do time", success: "Pipeline com etapas definidas e revisado toda semana.", owner: "roberta", level: "department", department: "com", status: "on_track" },
  { title: "Reduzir o tempo de carga dos painéis para 3 segundos", success: "95% das cargas de painel abaixo de 3 segundos.", owner: "henrique", level: "department", department: "prod", status: "off_track", offTrackNote: "O novo banco de análise ainda não está em produção." },
];

const at = (date: string, hour = 12) => `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;

function keyIndex(spec: StructureSpec, kind: "departments" | "teams", key: string): number {
  const i = spec[kind].findIndex((x) => x.key === key);
  if (i < 0) throw new Error(`Chave desconhecida: ${key}`);
  return i + 1;
}

export function addExecution(db: DemoDatabase, orgN: number, now: Date) {
  const orgId = demoId("organization", orgN, 1);
  const org = db.organizations.find((o) => o.id === orgId)!;
  const spec = orgN === NUVEM ? nuvemAgilStructure : litoralDadosStructure;
  const today = localDate(now, org.timezone);
  const fiscal = org.fiscal_year_start_month;

  // Períodos: 15 meses para trás e 24 para a frente (o worker manteria a janela).
  generatePeriods(org, addDays(today, -460), addDays(today, 730)).forEach((p, i) =>
    db.org_periods.push({ id: demoId("period", orgN, i + 1), organization_id: orgId, ...p, created_at: SEEDED_AT, updated_at: SEEDED_AT }),
  );

  const current = quarterOf(today, fiscal);
  const previous = quarterOf(addDays(current.starts_on, -1), fiscal);
  const next = quarterOf(addDays(current.ends_on, 1), fiscal);
  let cycleN = 0;
  const cycle = (q: { starts_on: string; ends_on: string }, status: "planned" | "active" | "closed") => {
    const row = {
      id: demoId("cycle", orgN, ++cycleN),
      organization_id: orgId,
      name: cycleName(q.starts_on, fiscal),
      starts_on: q.starts_on,
      ends_on: q.ends_on,
      status,
      closed_at: status === "closed" ? at(addDays(q.ends_on, 2)) : null,
      closed_by: status === "closed" ? MARINA.id : null,
      created_at: at(addDays(q.starts_on, -21)),
      updated_at: at(addDays(q.starts_on, -21)),
    };
    db.execution_cycles.push(row);
    return row;
  };
  const prevCycle = orgN === NUVEM ? cycle(previous, "closed") : null;
  const activeCycle = cycle(current, "active");
  // RN-EXE-002: o próximo ciclo nasce `planned` 21 dias antes do fim do ativo.
  if (daysBetween(today, current.ends_on) <= 21) cycle(next, "planned");

  let priorityN = 0;
  let milestoneN = 0;
  let updateN = 0;
  const add = (c: { id: string; starts_on: string; ends_on: string }, p: PrioritySpec, closedCycle: boolean, copiedFrom: string | null = null) => {
    const createdOn = copiedFrom ? c.starts_on : addDays(c.starts_on, -3);
    const lastDay = closedCycle ? c.ends_on : today;
    const closed = ["done", "not_done", "canceled"].includes(p.status);
    const row: PriorityRow = {
      id: demoId("priority", orgN, ++priorityN),
      organization_id: orgId,
      cycle_id: c.id,
      title: p.title,
      description: null,
      success_criteria: p.success,
      owner_user_id: USER[p.owner],
      level: p.level,
      department_id: p.department ? demoId("department", orgN, keyIndex(spec, "departments", p.department)) : null,
      team_id: p.team ? demoId("team", orgN, keyIndex(spec, "teams", p.team)) : null,
      goal_id: null,
      status: p.status,
      due_on: c.ends_on,
      last_update_at: null,
      closed_at: closed ? at(closedCycle ? c.ends_on : addDays(today, -2)) : null,
      closed_by: closed ? USER[p.owner] : null,
      close_note: closed ? (p.closeNote ?? null) : null,
      copied_from_id: copiedFrom,
      created_by: orgN === NUVEM && p.level !== "company" ? RAFAEL.id : MARINA.id,
      created_at: at(createdOn),
      updated_at: at(createdOn),
    };
    if (orgN === NUVEM && ["cs", "prod", "mkt", "fin"].includes(p.department ?? "")) row.created_by = USER[p.owner];
    if (orgN === LITORAL) row.created_by = MARINA.id;
    db.priorities.push(row);

    // Linha do tempo de atualizações semanais (RN-EXE-023), até a última atualização.
    const stopAt = closedCycle || closed ? lastDay : addDays(lastDay, -(p.staleDays ?? 3));
    const pushUpdate = (date: string, status: PriorityStatus, note: string | null) => {
      db.priority_updates.push({ id: demoId("priority_update", orgN, ++updateN), organization_id: orgId, priority_id: row.id, author_user_id: row.owner_user_id, status, note, created_at: at(date, 14) });
      row.last_update_at = at(date, 14);
      row.updated_at = at(date, 14);
    };
    const weeks: string[] = [];
    for (let d = addDays(c.starts_on, 7); d <= stopAt; d = addDays(d, 7)) weeks.push(d);
    if (!closed && weeks.at(-1) !== stopAt && stopAt > c.starts_on) weeks.push(stopAt);
    weeks.forEach((d, i) => {
      const last = i === weeks.length - 1;
      if (last && p.status === "off_track") pushUpdate(d, "off_track", p.offTrackNote ?? "Fora do previsto.");
      else if (last && closed) pushUpdate(d, p.status, p.closeNote ?? null);
      else pushUpdate(d, "on_track", i === 0 ? "Plano de trabalho definido." : null);
    });

    (p.milestones ?? []).forEach((m, i) => {
      const due = addDays(c.starts_on, m.dayOfCycle);
      db.priority_milestones.push({
        id: demoId("milestone", orgN, ++milestoneN),
        organization_id: orgId,
        priority_id: row.id,
        title: m.title,
        due_on: due > c.ends_on ? c.ends_on : due,
        done_at: m.done ? at(due) : null,
        done_by: m.done ? row.owner_user_id : null,
        position: i + 1,
        created_at: row.created_at,
        updated_at: row.created_at,
      });
    });
    return row;
  };

  if (orgN === NUVEM) {
    for (const p of NUVEM_PREVIOUS) {
      const original = add(prevCycle!, p, true);
      // RN-EXE-026: a não concluída foi copiada para o ciclo seguinte; a original continua not_done.
      if (p.copyToCurrent) add(activeCycle, { ...p, status: "on_track", closeNote: undefined }, false, original.id);
    }
    for (const p of NUVEM_CURRENT) add(activeCycle, p, false);
  } else {
    for (const p of LITORAL_CURRENT) add(activeCycle, p, false);
  }
}
