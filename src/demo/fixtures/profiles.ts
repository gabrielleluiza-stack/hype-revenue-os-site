import type { ProfileRow } from "../schema";
import { SEEDED_AT, demoId } from "./ids";

/**
 * Perfis fictícios para entrar no modo demonstração (D-12). Não há senha nem segurança.
 * O que cada perfil pode fazer vem dos papéis (member_roles) semeados em seed.ts,
 * a partir de docs/05-security/permission-matrix.yaml.
 */
export type DemoLoginCard = {
  profile: ProfileRow;
  /** Rótulos só para a tela de escolha de perfil. */
  roleLabel: string;
  jobTitle: string;
  description: string;
};

function profile(n: number, full_name: string, email: string): ProfileRow {
  return {
    id: demoId("profile", 0, n),
    full_name,
    email,
    avatar_path: null,
    locale: "pt-BR",
    created_at: SEEDED_AT,
    updated_at: SEEDED_AT,
  };
}

export const MARINA = profile(1, "Marina Couto", "marina.couto@nuvemagil.example");
export const RAFAEL = profile(2, "Rafael Tavares", "rafael.tavares@nuvemagil.example");
export const BIANCA = profile(3, "Bianca Lemos", "bianca.lemos@nuvemagil.example");
export const PAULO = profile(4, "Paulo Antunes", "paulo.antunes@consultoria.example");

/**
 * Outras pessoas que acessam o sistema (membros), sem cartão de entrada na demonstração.
 * Existem para que prioridades, tarefas e reuniões tenham responsáveis variados.
 */
export const OTHER_MEMBERS = {
  helena: profile(5, "Helena Vasconcelos", "helena.vasconcelos@nuvemagil.example"),
  andre: profile(6, "André Siqueira", "andre.siqueira@nuvemagil.example"),
  carolina: profile(7, "Carolina Nunes", "carolina.nunes@nuvemagil.example"),
  fernando: profile(8, "Fernando Aguiar", "fernando.aguiar@nuvemagil.example"),
  larissa: profile(9, "Larissa Prado", "larissa.prado@nuvemagil.example"),
  thiago: profile(10, "Thiago Ferraz", "thiago.ferraz@nuvemagil.example"),
  roberta: profile(11, "Roberta Alves", "roberta.alves@litoraldados.example"),
  henrique: profile(12, "Henrique Batista", "henrique.batista@litoraldados.example"),
};

export const demoLoginCards: DemoLoginCard[] = [
  {
    profile: MARINA,
    roleLabel: "Administradora",
    jobTitle: "CEO",
    description: "Vê a empresa inteira e administra pessoas, papéis e configurações. Também é membro da Litoral Dados.",
  },
  {
    profile: RAFAEL,
    roleLabel: "Gestor",
    jobTitle: "Head de Vendas",
    description: "Conduz a reunião semanal do time comercial e acompanha o departamento Comercial.",
  },
  {
    profile: BIANCA,
    roleLabel: "Colaboradora",
    jobTitle: "SDR",
    description: "Cuida das próprias tarefas, prioridades e negócios, e vê o que é da sua equipe.",
  },
  {
    profile: PAULO,
    roleLabel: "Consultor externo",
    jobTitle: "Consultor externo",
    description: "Acesso temporário para apoiar a gestão. Nunca administra a organização nem vê dados de pessoas.",
  },
];

export const demoProfiles: ProfileRow[] = [...demoLoginCards.map((c) => c.profile), ...Object.values(OTHER_MEMBERS)];
