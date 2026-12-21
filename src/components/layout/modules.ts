import {
  Bot,
  Briefcase,
  Gauge,
  Handshake,
  LayoutDashboard,
  ListChecks,
  Settings,
  Target,
  TrendingUp,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type ModuleDepth = "MVP" | "Prévia";

export type AppModule = {
  /** Segmento da rota em /app/[org]/<slug>. Vazio = Command Center. */
  slug: string;
  label: string;
  icon: LucideIcon;
  depth: ModuleDepth;
  /** Etapa do plano local em que o módulo ganha dados e ações. */
  stage: number;
  summary: string;
  /** Telas previstas. Para Execução e Metas, seguem a seção 7 da spec da E2. */
  screens: string[];
  /** Destaque no menu inferior do celular. */
  mobilePrimary?: boolean;
};

export const APP_MODULES: AppModule[] = [
  {
    slug: "",
    label: "Command Center",
    icon: LayoutDashboard,
    depth: "MVP",
    stage: 3,
    summary: "Painel fixo com os indicadores da semana, prioridades em risco, tarefas vencidas e a próxima reunião.",
    screens: ["Indicadores comerciais da semana", "Prioridades em risco", "Tarefas vencidas", "Próxima reunião semanal"],
    mobilePrimary: true,
  },
  {
    slug: "execucao",
    label: "Execução",
    icon: Target,
    depth: "MVP",
    stage: 3,
    summary: "Ciclo trimestral, prioridades com marcos, painel semanal, reunião semanal de gestão, issues e Plano Estratégico.",
    screens: [
      "Visão do ciclo e prioridades trimestrais",
      "Painel semanal de indicadores",
      "Reunião semanal: condução",
      "Issues da equipe",
      "Reuniões: séries e histórico",
      "Plano Estratégico",
      "Planejamento trimestral",
    ],
    mobilePrimary: true,
  },
  {
    slug: "metas",
    label: "Metas",
    icon: Gauge,
    depth: "MVP",
    stage: 3,
    summary: "Catálogo de métricas, metas por período e objetivos em árvore, num motor único (ADR-008).",
    screens: ["Catálogo de métricas", "Metas por período", "Objetivos", "Lançamento e correção de valores"],
  },
  {
    slug: "crm",
    label: "CRM",
    icon: Handshake,
    depth: "MVP",
    stage: 4,
    summary: "Pipeline, negócios, contatos, empresas e atividades. As métricas do CRM alimentam o painel semanal.",
    screens: ["Pipeline em quadro", "Negócios", "Contatos", "Empresas", "Atividades", "Importação CSV"],
    mobilePrimary: true,
  },
  {
    slug: "tarefas",
    label: "Minhas tarefas",
    icon: ListChecks,
    depth: "MVP",
    stage: 3,
    summary: "Uma lista única de tarefas de todas as origens: reunião, prioridade, issue, negócio (ADR-007).",
    screens: ["Vencidas, hoje, semana e depois", "Filtro por origem", "Concluir em um clique"],
  },
  {
    slug: "performance",
    label: "Performance",
    icon: TrendingUp,
    depth: "Prévia",
    stage: 5,
    summary: "Resultado por função comercial, metas individuais e funil por pessoa.",
    screens: ["Ranking por função", "Metas individuais", "Funil por pessoa"],
  },
  {
    slug: "carteiras",
    label: "Carteiras",
    icon: Briefcase,
    depth: "Prévia",
    stage: 5,
    summary: "Contas ativas, receita recorrente por cliente, renovações e saúde da conta com as evidências.",
    screens: ["Contas ativas", "Renovações", "Saúde da conta"],
  },
  {
    slug: "automacoes",
    label: "Automações",
    icon: Workflow,
    depth: "Prévia",
    stage: 5,
    summary: "Regras do tipo quando acontecer X, faça Y, com histórico de execuções e propostas para aprovar.",
    screens: ["Regras", "Histórico de execuções", "Propostas aguardando aprovação"],
  },
  {
    slug: "agentes",
    label: "Agentes de IA",
    icon: Bot,
    depth: "Prévia",
    stage: 5,
    summary: "Catálogo de agentes, propostas para aprovar e registro de execuções. Na fase local, execuções são simuladas.",
    screens: ["Catálogo de agentes", "Propostas para aprovar", "Registro de execuções simuladas"],
  },
  {
    slug: "configuracoes",
    label: "Configurações",
    icon: Settings,
    depth: "MVP",
    stage: 2,
    summary: "Organização, pessoas, equipes, papéis e permissões, e os dados de demonstração.",
    screens: ["Organização", "Pessoas e equipes", "Papéis e permissões", "Dados de demonstração"],
  },
];

export function moduleHref(org: string, slug: string): string {
  return slug ? `/app/${org}/${slug}` : `/app/${org}`;
}

export function findModule(slug: string): AppModule {
  const found = APP_MODULES.find((m) => m.slug === slug);
  if (!found) throw new Error(`Módulo desconhecido: ${slug}`);
  return found;
}
