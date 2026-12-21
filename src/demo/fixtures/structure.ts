import type { EmploymentStatus, SalesFunction, Seniority } from "../schema";

export type DemoUserKey =
  | "marina" | "rafael" | "bianca" | "helena" | "andre" | "carolina" | "fernando" | "larissa" | "thiago" | "roberta" | "henrique";

/**
 * Estrutura fictícia de cada organização, escrita por chaves legíveis.
 * seed.ts transforma as chaves em ids e monta as linhas das tabelas.
 */
export type StructureSpec = {
  departments: { key: string; name: string; parent?: string; head?: string }[];
  teams: { key: string; name: string; department: string; lead?: string }[];
  jobPositions: { key: string; name: string; seniority: Seniority; sales_function?: SalesFunction }[];
  people: {
    key: string;
    name: string;
    job: string;
    department: string;
    manager?: string;
    teams?: string[];
    /** Perfil de login vinculado (pessoa ≠ usuário, ADR-006). */
    user?: DemoUserKey;
    status?: EmploymentStatus;
    started_on: string;
    ended_on?: string;
  }[];
};

export const nuvemAgilStructure: StructureSpec = {
  departments: [
    { key: "dir", name: "Diretoria", head: "marina" },
    { key: "com", name: "Comercial", parent: "dir", head: "rafael" },
    { key: "cs", name: "Sucesso do Cliente", parent: "dir", head: "helena" },
    { key: "prod", name: "Produto e Engenharia", parent: "dir", head: "andre" },
    { key: "mkt", name: "Marketing", parent: "dir", head: "carolina" },
    { key: "fin", name: "Financeiro e Operações", parent: "dir", head: "fernando" },
  ],
  teams: [
    { key: "prevendas", name: "Pré-vendas", department: "com", lead: "larissa" },
    { key: "fechamento", name: "Fechamento", department: "com", lead: "thiago" },
    { key: "contas", name: "Contas e expansão", department: "cs", lead: "julia" },
    { key: "plataforma", name: "Squad Plataforma", department: "prod", lead: "renata" },
    { key: "integracoes", name: "Squad Integrações", department: "prod", lead: "sofia" },
    { key: "demanda", name: "Geração de demanda", department: "mkt", lead: "carolina" },
  ],
  jobPositions: [
    { key: "ceo", name: "CEO", seniority: "executive" },
    { key: "head-vendas", name: "Head de Vendas", seniority: "head", sales_function: "sales_manager" },
    { key: "sdr", name: "SDR", seniority: "junior", sales_function: "sdr" },
    { key: "bdr", name: "BDR", seniority: "mid", sales_function: "bdr" },
    { key: "closer", name: "Executivo(a) de Contas", seniority: "senior", sales_function: "closer" },
    { key: "am", name: "Gerente de Contas", seniority: "mid", sales_function: "account_manager" },
    { key: "head-cs", name: "Head de Sucesso do Cliente", seniority: "head" },
    { key: "cs", name: "Analista de Sucesso do Cliente", seniority: "mid" },
    { key: "head-prod", name: "Head de Produto e Engenharia", seniority: "head" },
    { key: "pm", name: "Product Manager", seniority: "senior" },
    { key: "dev", name: "Pessoa Desenvolvedora", seniority: "mid" },
    { key: "dev-sr", name: "Pessoa Desenvolvedora Sênior", seniority: "senior" },
    { key: "mkt-lead", name: "Gerente de Marketing", seniority: "lead" },
    { key: "mkt", name: "Analista de Marketing", seniority: "mid" },
    { key: "cfo", name: "Diretor(a) Financeiro e de Operações", seniority: "executive" },
    { key: "fin", name: "Analista Financeiro", seniority: "mid" },
  ],
  people: [
    { key: "marina", name: "Marina Couto", job: "ceo", department: "dir", user: "marina", started_on: "2019-03-01" },
    { key: "rafael", name: "Rafael Tavares", job: "head-vendas", department: "com", manager: "marina", user: "rafael", started_on: "2021-02-15" },
    { key: "bianca", name: "Bianca Lemos", job: "sdr", department: "com", manager: "larissa", teams: ["prevendas"], user: "bianca", started_on: "2025-04-07" },
    { key: "larissa", name: "Larissa Prado", job: "bdr", department: "com", manager: "rafael", teams: ["prevendas"], user: "larissa", started_on: "2023-01-09" },
    { key: "diego", name: "Diego Martins", job: "sdr", department: "com", manager: "larissa", teams: ["prevendas"], started_on: "2025-08-04" },
    { key: "ricardo", name: "Ricardo Monteiro", job: "sdr", department: "com", manager: "larissa", teams: ["prevendas"], started_on: "2026-02-02" },
    { key: "thiago", name: "Thiago Ferraz", job: "closer", department: "com", manager: "rafael", teams: ["fechamento"], user: "thiago", started_on: "2022-06-13" },
    { key: "camila", name: "Camila Duarte", job: "closer", department: "com", manager: "rafael", teams: ["fechamento"], started_on: "2023-09-18" },
    { key: "gustavo", name: "Gustavo Neri", job: "am", department: "com", manager: "rafael", teams: ["fechamento", "contas"], started_on: "2024-03-11" },
    { key: "helena", name: "Helena Vasconcelos", job: "head-cs", department: "cs", manager: "marina", user: "helena", started_on: "2020-11-03" },
    { key: "julia", name: "Júlia Barros", job: "cs", department: "cs", manager: "helena", teams: ["contas"], started_on: "2022-01-17" },
    { key: "otavio", name: "Otávio Reis", job: "cs", department: "cs", manager: "helena", teams: ["contas"], started_on: "2024-07-01" },
    { key: "patricia", name: "Patrícia Gomes", job: "cs", department: "cs", manager: "helena", teams: ["contas"], status: "on_leave", started_on: "2023-05-22" },
    { key: "andre", name: "André Siqueira", job: "head-prod", department: "prod", manager: "marina", user: "andre", started_on: "2019-06-10" },
    { key: "renata", name: "Renata Lopes", job: "pm", department: "prod", manager: "andre", teams: ["plataforma"], started_on: "2021-10-04" },
    { key: "felipe", name: "Felipe Cardoso", job: "dev-sr", department: "prod", manager: "renata", teams: ["plataforma"], started_on: "2020-02-03" },
    { key: "lucas", name: "Lucas Amaral", job: "dev", department: "prod", manager: "renata", teams: ["plataforma"], started_on: "2023-03-06" },
    { key: "eduardo", name: "Eduardo Pinheiro", job: "dev", department: "prod", manager: "renata", teams: ["plataforma"], started_on: "2024-09-02" },
    { key: "sofia", name: "Sofia Mendes", job: "dev-sr", department: "prod", manager: "andre", teams: ["integracoes"], started_on: "2021-05-17" },
    { key: "vinicius", name: "Vinícius Paiva", job: "dev", department: "prod", manager: "sofia", teams: ["integracoes"], started_on: "2022-08-08" },
    { key: "natalia", name: "Natália Freitas", job: "dev", department: "prod", manager: "sofia", teams: ["integracoes"], started_on: "2025-01-13" },
    { key: "carolina", name: "Carolina Nunes", job: "mkt-lead", department: "mkt", manager: "marina", teams: ["demanda"], user: "carolina", started_on: "2021-07-12" },
    { key: "bruno", name: "Bruno Teixeira", job: "mkt", department: "mkt", manager: "carolina", teams: ["demanda"], started_on: "2023-11-06" },
    { key: "isabela", name: "Isabela Campos", job: "mkt", department: "mkt", manager: "carolina", teams: ["demanda"], started_on: "2025-02-17" },
    { key: "fernando", name: "Fernando Aguiar", job: "cfo", department: "fin", manager: "marina", user: "fernando", started_on: "2020-04-01" },
    { key: "aline", name: "Aline Moura", job: "fin", department: "fin", manager: "fernando", started_on: "2022-10-10" },
    { key: "mateus", name: "Mateus Lima", job: "sdr", department: "com", manager: "larissa", status: "terminated", started_on: "2024-02-05", ended_on: "2025-10-31" },
  ],
};

export const litoralDadosStructure: StructureSpec = {
  departments: [
    { key: "dir", name: "Diretoria", head: "marina" },
    { key: "com", name: "Comercial", parent: "dir", head: "roberta" },
    { key: "prod", name: "Produto", parent: "dir", head: "henrique" },
    { key: "ops", name: "Operações", parent: "dir", head: "samuel" },
  ],
  teams: [
    { key: "vendas", name: "Vendas", department: "com", lead: "roberta" },
    { key: "produto", name: "Time de Produto", department: "prod", lead: "henrique" },
    { key: "atendimento", name: "Atendimento", department: "ops", lead: "livia" },
  ],
  jobPositions: [
    { key: "ceo", name: "CEO", seniority: "executive" },
    { key: "head-com", name: "Head Comercial", seniority: "head", sales_function: "sales_manager" },
    { key: "sdr", name: "SDR", seniority: "junior", sales_function: "sdr" },
    { key: "closer", name: "Executiva(o) de Contas", seniority: "senior", sales_function: "closer" },
    { key: "head-prod", name: "Head de Produto", seniority: "head" },
    { key: "dev", name: "Pessoa Desenvolvedora", seniority: "mid" },
    { key: "cs", name: "Analista de Atendimento", seniority: "mid" },
    { key: "ops", name: "Coordenador(a) de Operações", seniority: "lead" },
  ],
  people: [
    { key: "marina", name: "Marina Couto", job: "ceo", department: "dir", user: "marina", started_on: "2023-08-01" },
    { key: "roberta", name: "Roberta Alves", job: "head-com", department: "com", manager: "marina", teams: ["vendas"], user: "roberta", started_on: "2023-09-04" },
    { key: "caio", name: "Caio Ventura", job: "sdr", department: "com", manager: "roberta", teams: ["vendas"], started_on: "2025-03-10" },
    { key: "priscila", name: "Priscila Moraes", job: "closer", department: "com", manager: "roberta", teams: ["vendas"], started_on: "2024-01-15" },
    { key: "henrique", name: "Henrique Batista", job: "head-prod", department: "prod", manager: "marina", teams: ["produto"], user: "henrique", started_on: "2023-08-01" },
    { key: "yasmin", name: "Yasmin Rezende", job: "dev", department: "prod", manager: "henrique", teams: ["produto"], started_on: "2024-05-06" },
    { key: "daniel", name: "Daniel Coelho", job: "dev", department: "prod", manager: "henrique", teams: ["produto"], started_on: "2025-06-02" },
    { key: "livia", name: "Lívia Matos", job: "cs", department: "ops", manager: "samuel", teams: ["atendimento"], started_on: "2024-10-07" },
    { key: "samuel", name: "Samuel Rios", job: "ops", department: "ops", manager: "marina", started_on: "2023-11-13" },
  ],
};
