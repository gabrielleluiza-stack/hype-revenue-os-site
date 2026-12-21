import { addDays, localDate } from "@/core/calendar";

import type { DemoDatabase, IssueHorizon, IssueRow, IssueStatus, TaskOrigin, TaskPriority, TaskRow, TaskStatus } from "../schema";
import { demoId } from "./ids";
import { NUVEM } from "./organizations";
import { BIANCA, MARINA, OTHER_MEMBERS, RAFAEL } from "./profiles";
import { litoralDadosStructure, nuvemAgilStructure, type StructureSpec } from "./structure";

/**
 * Issues e tarefas fictícias (E2, ADR-007), com datas relativas a hoje.
 * Textos da Hype sobre empresas de software (D-03, D-11).
 */

const USER: Record<string, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  bianca: BIANCA.id,
  ...Object.fromEntries(Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id])),
};

type IssueSpec = {
  team: string;
  title: string;
  description?: string;
  raisedBy: string;
  owner?: string;
  horizon?: IssueHorizon;
  rank?: number;
  status?: IssueStatus;
  resolution?: string;
  /** Dias desde a criação. */
  age: number;
  priority?: string;
};

type TaskSpec = {
  title: string;
  assignee: string;
  createdBy: string;
  team?: string;
  /** Dias a partir de hoje (negativo = vencida). */
  due: number;
  priority?: TaskPriority;
  status?: TaskStatus;
  origin?: TaskOrigin;
  issue?: string;
  priorityTitle?: string;
  completionCriteria?: string;
  dependsOn?: string;
  age?: number;
};

const NUVEM_ISSUES: IssueSpec[] = [
  { team: "prevendas", title: "Leads de evento chegam sem cargo e sem tamanho da empresa", description: "Metade dos leads do último evento veio sem os campos que usamos para qualificar.", raisedBy: "bianca", owner: "larissa", rank: 1, age: 6 },
  { team: "prevendas", title: "Taxa de resposta dos e-mails frios caiu para 2%", raisedBy: "larissa", rank: 2, age: 9 },
  { team: "prevendas", title: "Agenda dos executivos de contas lotada nas quintas", raisedBy: "bianca", rank: 3, age: 4 },
  { team: "prevendas", title: "Roteiro de ligação desatualizado depois da nova página de preços", raisedBy: "larissa", age: 12 },
  { team: "prevendas", title: "Ferramenta de discagem cai em chamadas longas", raisedBy: "bianca", age: 41 },
  { team: "prevendas", title: "Definir meta de reuniões para quem está em rampa", raisedBy: "rafael", horizon: "quarterly", age: 20 },
  { team: "prevendas", title: "Leads duplicados no CRM", raisedBy: "larissa", status: "resolved", resolution: "Ativamos a regra de deduplicação por e-mail e domínio; a Larissa revisa o relatório toda segunda.", age: 25 },
  { team: "fechamento", title: "Aprovação de desconto acima de 15% demora 3 dias", description: "Clientes desistem enquanto esperam a aprovação.", raisedBy: "thiago", owner: "rafael", rank: 1, age: 8, priority: "Reduzir o ciclo de vendas para 45 dias" },
  { team: "fechamento", title: "Contrato padrão não tem cláusula de SSO", raisedBy: "thiago", rank: 2, age: 5 },
  { team: "fechamento", title: "Propostas sem caso de sucesso do mesmo segmento", raisedBy: "thiago", age: 15 },
  { team: "fechamento", title: "Preço do plano Enterprise para menos de 50 usuários", raisedBy: "rafael", horizon: "quarterly", age: 30 },
  { team: "contas", title: "Clientes pedem relatório de uso por equipe", raisedBy: "helena", rank: 1, age: 10 },
  { team: "contas", title: "Renovações vencendo sem aviso de 60 dias", raisedBy: "helena", age: 35 },
  { team: "plataforma", title: "Tempo de build passou de 20 minutos", raisedBy: "andre", rank: 1, age: 7 },
  { team: "plataforma", title: "Alertas de erro sem dono na madrugada", raisedBy: "andre", age: 18, status: "dropped", resolution: "O plantão foi para a equipe de Integrações, que já tem a escala." },
  { team: "demanda", title: "Página de captura do webinar converte metade do normal", raisedBy: "carolina", rank: 1, age: 3 },
];

const LITORAL_ISSUES: IssueSpec[] = [
  { team: "vendas", title: "Demonstração trava com bases acima de 1 milhão de linhas", raisedBy: "roberta", rank: 1, age: 5 },
  { team: "produto", title: "Conector do Google Sheets perde a autenticação", raisedBy: "henrique", rank: 1, age: 9 },
  { team: "vendas", title: "Sem material para o setor de varejo", raisedBy: "roberta", age: 14 },
];

const NUVEM_TASKS: TaskSpec[] = [
  { title: "Pedir ao time de eventos a planilha completa dos leads", assignee: "bianca", createdBy: "larissa", team: "prevendas", due: -3, priority: "high", origin: "issue", issue: "Leads de evento chegam sem cargo e sem tamanho da empresa" },
  { title: "Enriquecer os 40 leads do evento com cargo e porte", assignee: "bianca", createdBy: "larissa", team: "prevendas", due: 2, origin: "issue", issue: "Leads de evento chegam sem cargo e sem tamanho da empresa", dependsOn: "Pedir ao time de eventos a planilha completa dos leads", completionCriteria: "Os 40 leads com cargo e porte preenchidos no CRM." },
  { title: "Ligar para os 15 leads aceitos ontem", assignee: "bianca", createdBy: "bianca", team: "prevendas", due: 0, priority: "urgent", status: "in_progress" },
  { title: "Atualizar o roteiro de ligação com os novos preços", assignee: "bianca", createdBy: "rafael", team: "prevendas", due: 4, origin: "priority", priorityTitle: "Padronizar a qualificação de leads" },
  { title: "Revisar a cadência de e-mails frios", assignee: "bianca", createdBy: "larissa", team: "prevendas", due: 12, priority: "low" },
  { title: "Registrar motivos de perda da semana", assignee: "bianca", createdBy: "bianca", due: -8, status: "done", age: 12 },
  { title: "Testar a nova ferramenta de discagem", assignee: "bianca", createdBy: "larissa", team: "prevendas", due: 6, status: "blocked" },
  { title: "Propor alçada de desconto para o gestor de contas", assignee: "rafael", createdBy: "rafael", team: "fechamento", due: 1, priority: "high", origin: "issue", issue: "Aprovação de desconto acima de 15% demora 3 dias" },
  { title: "Revisar as propostas paradas há mais de 10 dias", assignee: "thiago", createdBy: "rafael", team: "fechamento", due: -1, origin: "priority", priorityTitle: "Reduzir o ciclo de vendas para 45 dias" },
  { title: "Pedir ao jurídico a cláusula padrão de SSO", assignee: "thiago", createdBy: "thiago", team: "fechamento", due: 5, origin: "issue", issue: "Contrato padrão não tem cláusula de SSO" },
  { title: "Fechar o plano de contratação do Fechamento", assignee: "rafael", createdBy: "marina", due: 7, origin: "priority", priorityTitle: "Contratar duas pessoas para o time de Fechamento" },
  { title: "Aprovar o orçamento de eventos do 1º trimestre", assignee: "marina", createdBy: "fernando", due: 3, priority: "high" },
  { title: "Revisar o contrato do segundo piloto de SSO", assignee: "marina", createdBy: "andre", due: -2, priority: "urgent", origin: "priority", priorityTitle: "Lançar o plano Enterprise com login único (SSO)" },
  { title: "Preparar o relatório de churn de novembro", assignee: "helena", createdBy: "helena", team: "contas", due: 2 },
  { title: "Avisar clientes com renovação em fevereiro", assignee: "helena", createdBy: "marina", team: "contas", due: 9, origin: "issue", issue: "Renovações vencendo sem aviso de 60 dias" },
  { title: "Medir o tempo de cada etapa do build", assignee: "andre", createdBy: "andre", team: "plataforma", due: 1, origin: "issue", issue: "Tempo de build passou de 20 minutos" },
  { title: "Refazer o formulário da página do webinar", assignee: "carolina", createdBy: "carolina", team: "demanda", due: 0, priority: "high", origin: "issue", issue: "Página de captura do webinar converte metade do normal" },
  { title: "Conciliar as faturas do novo gateway", assignee: "fernando", createdBy: "fernando", due: -4, status: "canceled", age: 10 },
];

const LITORAL_TASKS: TaskSpec[] = [
  { title: "Limitar a demonstração a uma amostra de 100 mil linhas", assignee: "henrique", createdBy: "roberta", team: "produto", due: 3, origin: "issue", issue: "Demonstração trava com bases acima de 1 milhão de linhas" },
  { title: "Revisar o pipeline com o time de vendas", assignee: "roberta", createdBy: "marina", team: "vendas", due: 1 },
  { title: "Aprovar a política de reembolso", assignee: "marina", createdBy: "marina", due: -1 },
];

const at = (date: string, hour = 12) => `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;

export function addIssuesAndTasks(db: DemoDatabase, orgN: number, now: Date) {
  const orgId = demoId("organization", orgN, 1);
  const org = db.organizations.find((o) => o.id === orgId)!;
  const spec: StructureSpec = orgN === NUVEM ? nuvemAgilStructure : litoralDadosStructure;
  const today = localDate(now, org.timezone);
  const teamId = (key: string) => {
    const i = spec.teams.findIndex((t) => t.key === key);
    if (i < 0) throw new Error(`Equipe desconhecida: ${key}`);
    return demoId("team", orgN, i + 1);
  };
  const priorityId = (title: string) => {
    const p = db.priorities.find((x) => x.organization_id === orgId && x.title === title && (x.status === "on_track" || x.status === "off_track"));
    if (!p) throw new Error(`Prioridade desconhecida: ${title}`);
    return p.id;
  };

  const issues = orgN === NUVEM ? NUVEM_ISSUES : LITORAL_ISSUES;
  const issueByTitle = new Map<string, IssueRow>();
  issues.forEach((s, i) => {
    const created = at(addDays(today, -s.age), 13);
    const status = s.status ?? "open";
    const closed = status !== "open";
    const row: IssueRow = {
      id: demoId("issue", orgN, i + 1),
      organization_id: orgId,
      team_id: teamId(s.team),
      horizon: s.horizon ?? "weekly",
      title: s.title,
      description: s.description ?? null,
      raised_by: USER[s.raisedBy],
      owner_user_id: s.owner ? USER[s.owner] : null,
      source: s.priority ? "priority" : "manual",
      priority_id: s.priority ? priorityId(s.priority) : null,
      metric_id: null,
      goal_id: null,
      rank: closed ? null : (s.rank ?? null),
      status,
      resolution: s.resolution ?? null,
      resolved_at: closed ? at(addDays(today, -Math.max(1, s.age - 5)), 15) : null,
      resolved_by: closed ? USER[s.raisedBy] : null,
      resolved_in_meeting_id: null,
      created_at: created,
      updated_at: closed ? at(addDays(today, -Math.max(1, s.age - 5)), 15) : created,
    };
    db.issues.push(row);
    issueByTitle.set(s.title, row);
  });

  const tasks = orgN === NUVEM ? NUVEM_TASKS : LITORAL_TASKS;
  const taskByTitle = new Map<string, TaskRow>();
  tasks.forEach((s, i) => {
    const created = at(addDays(today, -(s.age ?? 5)), 11);
    const status = s.status ?? "open";
    const issue = s.issue ? issueByTitle.get(s.issue) : undefined;
    if (s.issue && !issue) throw new Error(`Issue desconhecida: ${s.issue}`);
    const origin: TaskOrigin = s.origin ?? "manual";
    const row: TaskRow = {
      id: demoId("task", orgN, i + 1),
      organization_id: orgId,
      title: s.title,
      description: null,
      assignee_user_id: USER[s.assignee],
      created_by: USER[s.createdBy],
      team_id: s.team ? teamId(s.team) : null,
      due_on: addDays(today, s.due),
      priority: s.priority ?? "normal",
      status,
      completion_criteria: s.completionCriteria ?? null,
      origin_type: origin,
      origin_ref: issue?.id ?? (s.priorityTitle ? priorityId(s.priorityTitle) : null),
      meeting_id: null,
      priority_id: s.priorityTitle ? priorityId(s.priorityTitle) : null,
      issue_id: issue?.id ?? null,
      goal_id: null,
      completed_at: status === "done" ? at(addDays(today, s.due), 17) : null,
      completed_by: status === "done" ? USER[s.assignee] : null,
      canceled_reason: status === "canceled" ? "O gateway antigo foi desligado antes da conciliação." : null,
      created_at: created,
      updated_at: created,
    };
    db.tasks.push(row);
    taskByTitle.set(s.title, row);
  });
  for (const s of tasks) {
    if (!s.dependsOn) continue;
    db.task_dependencies.push({ organization_id: orgId, task_id: taskByTitle.get(s.title)!.id, depends_on_task_id: taskByTitle.get(s.dependsOn)!.id });
  }
}
