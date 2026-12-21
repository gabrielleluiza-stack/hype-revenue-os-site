import {
  Bot,
  Briefcase,
  CalendarCheck,
  Gauge,
  Handshake,
  LayoutDashboard,
  ListChecks,
  Target,
  TrendingUp,
  Workflow,
} from "lucide-react";

/** Pilares do produto (PRD §1, com a nomenclatura do glossário D-11). */
export const PILLARS = [
  { title: "Gerir", text: "Empresa, pessoas, metas e processos no mesmo lugar." },
  { title: "Executar", text: "Prioridades trimestrais, tarefas e reunião semanal de gestão." },
  { title: "Desenvolver", text: "Competências, acompanhamento e performance do time." },
  { title: "Otimizar", text: "Automações e inteligência para melhorar a cada ciclo." },
];

/** As cinco perguntas que o produto responde (PRD §1.2). */
export const QUESTIONS = [
  { q: "Onde queremos chegar?", a: "Plano Estratégico, metas e prioridades trimestrais." },
  { q: "Como estamos performando?", a: "Painel semanal de indicadores e resultados." },
  { q: "O que precisa ser feito?", a: "Tarefas, prioridades, processos e automações." },
  { q: "Quem precisa evoluir?", a: "Competências, acompanhamento e desenvolvimento." },
  { q: "O que precisamos corrigir?", a: "Lista de issues e resolução em três etapas: entender, decidir, agir." },
];

export const MODULES = [
  { icon: LayoutDashboard, name: "Command Center", text: "Os números da semana, as prioridades em risco e as tarefas vencidas, num painel só." },
  { icon: Target, name: "Execução", text: "Prioridades trimestrais com marcos, lista de issues e Plano Estratégico." },
  { icon: CalendarCheck, name: "Reunião semanal de gestão", text: "Pauta com tempos, indicadores ao vivo, issues resolvidas e tarefas com dono e prazo." },
  { icon: Gauge, name: "Metas", text: "Métricas, metas por período e objetivos em árvore, com histórico que não se apaga." },
  { icon: Handshake, name: "CRM", text: "Pipeline, contatos, empresas e atividades. Cada negócio ganho alimenta o painel semanal." },
  { icon: ListChecks, name: "Tarefas", text: "Uma lista só, venha a tarefa de uma reunião, de uma prioridade ou de um negócio." },
  { icon: TrendingUp, name: "Performance", text: "Resultado por função, como SDR e closer, e funil por pessoa." },
  { icon: Briefcase, name: "Carteiras", text: "Contas ativas, receita recorrente, renovações e saúde de cada cliente com evidências." },
  { icon: Workflow, name: "Automações", text: "Regras do tipo quando acontecer X, faça Y, com aprovação para o que é sensível." },
  { icon: Bot, name: "Agentes de IA", text: "Agentes que explicam desvios e propõem ações. Nenhuma ação sem aprovação humana." },
];
