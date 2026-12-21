# Hype Revenue OS — Diagnóstico do PRD

> Status: Diagnóstico de 19/12/2026; decisões posteriores prevalecem · Fonte: https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb

Dec 19, 2026 · @Gabrielle

O PRD v1.0 é um bom documento de visão, mas ainda não é uma especificação executável: estimo que cubra cerca de um terço do que o Claude Code precisa para implementar sem improvisar. Os maiores riscos não estão nas funcionalidades, e sim em cinco decisões estruturais que o PRD deixa abertas ou contraditórias: identidade da pessoa versus usuário, motor único de métricas e metas, entidade única de tarefas, caminho de acesso a dados com RLS e identidade dos agentes de IA.

## Como ler este documento

Cada afirmação relevante carrega um rótulo:

| Rótulo | Significado |
| --- | --- |
| **\[Aprovada\]** | Está na seção 2 do PRD (“Decisões consolidadas”) ou foi definida por você na missão. Só muda com ADR, justificativa e impacto. |
| **\[Recomendação\]** | Minha posição como arquiteto. Vira decisão quando você aprovar o ADR correspondente. |
| **\[Hipótese\]** | Suposição plausível que precisa de validação (spike técnico, entrevista, parecer jurídico). |
| **\[Pendente\]** | Decisão que só você ou a liderança da Hype pode tomar. Está consolidada na última seção. |

Observação importante sobre o status do PRD: a maior parte do texto está escrita como recomendação em primeira pessoa (“Minha recomendação é...”). Apenas a tabela da seção 2 tem linguagem de decisão. Por isso, trato as seções 11 (“Arquitetura técnica definitiva”) e 12 (“modelo definitivo”) como **\[Recomendação\]**, e não como decisões aprovadas. A seção 23 do próprio PRD confirma isso ao listar arquitetura, banco e backend como “decisões ainda pendentes”.

Identificadores usados abaixo: L-xx (lacuna), C-xx (contradição), D-xx (decisão pendente), ADR-xxx (registro de decisão de arquitetura proposto).

## 1. Diagnóstico de completude do PRD

O PRD está forte em visão, posicionamento e princípios, e fraco em tudo que o desenvolvimento consome diretamente: requisitos rastreáveis, regras de negócio, colunas, estados, permissões granulares e critérios de aceite por funcionalidade. Só o CRM tem requisitos com ID e prioridade (12 itens); os outros nove domínios são listas de funcionalidades.

| Dimensão | Situação | O que existe | O que falta para ser executável |
| --- | --- | --- | --- |
| Visão e posicionamento | Completa | Tagline, 4 pilares, 5 perguntas, 10 domínios | Nada crítico |
| Personas e comprador | Ausente | Perfis de visualização do Command Center | Quem compra, quem usa, dores, ICP do próprio SaaS |
| Escopo e MVP | Ausente | P0 só no CRM; três marcos na seção 24 | Corte explícito do MVP comercializável e do que fica fora |
| Requisitos funcionais | Parcial | 12 requisitos de CRM; listas nos demais | IDs, prioridade e rastreabilidade em todos os domínios |
| Histórias e critérios de aceite | Ausente | Critérios por área na seção 20 (nível produto) | Histórias por módulo com critérios Dado/Quando/Então |
| Regras de negócio | Parcial | Boas regras pontuais (Health Score, IA não decide sobre pessoas) | Máquinas de estado, cálculos, regras de ganho/perda, status de Rock, deduplicação |
| Modelo de dados | Parcial | \~150 tabelas nomeadas; colunas só em identidade; SQL de 4 tabelas | Colunas, tipos, FKs, índices, enums e dicionário de dados |
| Permissões | Parcial | Matriz 4 perfis × 12 funcionalidades; princípio RBAC + ABAC | Catálogo de permissões, atributos ABAC, regras de dados sensíveis |
| Arquitetura técnica | Parcial | Monólito modular, stack, diagrama lógico | Caminho de acesso a dados, workers, transações, ambientes |
| Agentes de IA | Parcial | Catálogo, limites, autonomia, princípios de segurança | Contrato de ferramentas, identidade de execução, custo, avaliação |
| Requisitos não funcionais | Ausente | Nenhum número | Volumes, latência, SLA, RPO/RTO, região de dados |
| LGPD e governança | Parcial | Lista de requisitos e princípios | Registro de operações, prazos de retenção, fluxo de direitos do titular |
| Integrações | Ausente | Nomes (HubSpot, WhatsApp, e-mail, calendário) | Direção, frequência, conflito, credenciais, custos |
| Billing SaaS | Ausente | Nomes de planos propostos | Gateway, Pix/boleto, nota fiscal, entitlements |
| UX | Parcial | Navegação, telas obrigatórias, padrões | Protótipos, estados vazios, design system |
| Métricas de sucesso | Completa | Negócio, produto e impacto | Metas numéricas por fase |
| Roadmap | Parcial | 8 etapas, 27 a 45 semanas | Tamanho da equipe, critérios de saída por etapa |

Leitura geral: o documento serve para alinhar a visão e para orientar o Discovery. Ele ainda não serve como entrada direta para o Claude Code. Usá-lo assim levaria o código a decidir regras de negócio por conta própria, que é exatamente o que você quer evitar.

## 2. Lacunas

Identifiquei 26 lacunas; 7 são bloqueantes, ou seja, impedem modelar o banco ou as permissões com segurança. As bloqueantes precisam de resposta no Discovery, antes da primeira migration.

| ID | Área | Lacuna | Por que importa | Severidade |
| --- | --- | --- | --- | --- |
| L-01 | Dados | Não existe a entidade “pessoa na organização” separada de “usuário com login” | Organograma, Accountability Chart, avaliações e PDIs precisam de pessoas que talvez nunca façam login. Hoje avaliações apontam para `profiles`, que é global | Bloqueante |
| L-02 | Métricas | Não há motor de definição de métricas (fonte, fórmula, agregação, período) | Scorecards, metas, Sales Performance, Command Center e Health Score dependem dele. É a espinha do produto | Bloqueante |
| L-03 | Permissões | Atributos ABAC não definidos (o que é “equipe”, “departamento”, “escopo autorizado”) | Sem isso, RLS e matriz de testes não podem ser escritos | Bloqueante |
| L-04 | Multi-tenancy | Acesso do Consultor Hype e do suporte às organizações clientes não está modelado | Fronteira de isolamento entre tenants e base para LGPD (operador versus controlador) | Bloqueante |
| L-05 | Arquitetura | Caminho de acesso a dados indefinido (navegador direto no Supabase ou só via servidor) | Define onde ficam regras, auditoria e transações | Bloqueante |
| L-06 | Produto | MVP comercializável não definido | Sem corte de escopo, o roadmap de 27 a 45 semanas vira o MVP | Bloqueante |
| L-07 | Integrações | Papel do HubSpot indefinido: origem de migração, sincronização bidirecional ou coexistência | Muda o modelo do CRM, o custo e o posicionamento | Bloqueante |
| L-08 | Dados | Calendário e períodos (semana EOS, trimestre, ano fiscal, fuso por organização ou usuário) | Scorecards semanais e Rocks trimestrais calculam errado sem isso | Alta |
| L-09 | CRM | Histórico de etapas do negócio não modelado | Conversão por etapa, velocidade de funil e forecast dependem dele | Alta |
| L-10 | CRM | Relação contato–empresa é 1:N no ERD | B2B real exige N:N com papel (decisor, usuário); B2C exige contato sem empresa | Alta |
| L-11 | CRM | Modelo de campos personalizados (EAV ou JSONB) sem decisão | Afeta filtros, relatórios e desempenho | Alta |
| L-12 | CRM | Método de forecast (CRM-011) não definido | Ponderado por etapa, por categoria, por julgamento do vendedor? | Média |
| L-13 | Atividades | Origem de ligações, gravações e transcrições não definida | SDR Coach e análise de chamadas dependem de telefonia ou upload | Alta |
| L-14 | Knowledge | Domínio Knowledge & Enablement não tem tabelas na seção 12 | Playbooks e a base de conhecimento dos agentes (RAG) ficam sem modelo | Alta |
| L-15 | Command Center | Sem modelo de dados (snapshots, dashboards, configuração de widgets) | Dashboards sobre o banco transacional não escalam | Média |
| L-16 | Execução | Contratos de clientes finais não modelados no CRM (citados em 4.2) | Retenção, renovação e Health Score dependem de contratos | Alta |
| L-17 | Não funcional | Nenhum volume, latência, SLA, RPO ou RTO | Impossível dimensionar plano Supabase, índices e particionamento | Alta |
| L-18 | LGPD | Sem registro de operações de tratamento, prazos de retenção e fluxo de direitos do titular | Requisito legal; precisa estar no produto antes do primeiro cliente externo | Alta |
| L-19 | LGPD | Transferência internacional para provedores de IA não tratada | Envio de dados de clientes a provedores fora do Brasil exige base contratual | Alta |
| L-20 | Billing | Gateway, Pix, boleto, emissão de NFS-e e entitlements por plano | Sem isso não há comercialização | Alta |
| L-21 | Plataforma | Notificações: canais, preferências, resumo diário | Transversal a automações, Rocks, tarefas e agentes | Média |
| L-22 | Plataforma | Busca global com respeito a permissões | Fácil vazar registros por busca se não for desenhada com RLS | Média |
| L-23 | Plataforma | Importação, exportação, portabilidade e encerramento de tenant | LGPD e confiança comercial | Média |
| L-24 | Dados | Moeda e idioma: só BRL e pt-BR, mas sem coluna de moeda prevista | Adicionar moeda depois exige migração de todos os valores | Média |
| L-25 | Engenharia | Ambientes (dev, staging, prod), estratégia de migrations, seeds, observabilidade e SLOs | Base para o Claude Code trabalhar com segurança | Alta |
| L-26 | Gestão | Tamanho e perfil da equipe não informados | As estimativas do roadmap não podem ser validadas | Alta |

## 3. Contradições

Encontrei 16 contradições. As mais caras são C-03 (o MVP não pode ser comercializado antes de tudo estar pronto), C-04 e C-05 (entidades duplicadas que quebram a promessa de “módulos conectados”) e C-06 (avaliações ligadas à identidade global).

| ID | Onde | Contradição | Resolução proposta |
| --- | --- | --- | --- |
| C-01 | §11, §12 versus §23 | Arquitetura e banco são chamados de “definitivos”, mas a §23 lista arquitetura, banco e backend como pendentes | **\[Recomendação\]** Tratar §11 e §12 como recomendação até a aprovação dos ADRs 001 a 005 |
| C-02 | §2 versus §3.3 e §23 | “EOS completo” é decisão consolidada, mas o próprio PRD diz que ferramentas e conteúdos oficiais exigem licenciamento. A EOS Worldwide marca como suas, entre outras, Level 10 Meeting™, IDS™, V/TO™, Core Focus™ e Traction® ([fonte](https://www.eosworldwide.com/blog/bts-eos-language)) | **\[Recomendação\]** Nomes próprios e genéricos nas telas e no código (ex.: “Reunião semanal de gestão”, “Prioridades trimestrais”); “compatível com EOS” só em material comercial e após parecer jurídico. **\[Pendente\]** D-04 |
| C-03 | §4 e §24 versus §20 | P0 “obrigatório para o MVP” só existe no CRM, e a §24 coloca o diferencial no segundo marco. Já a §20 exige todos os módulos, IA, integrações e billing antes de comercializar | **\[Recomendação\]** Critérios de aceite por entrega, não só para o produto inteiro. MVP definido na seção 10 |
| C-04 | §12.3, §12.4, §12.6, §8.3 | Quatro entidades de “ação”: `tasks`, `meeting_todos`, `rock_milestones` (parcial) e `development_actions`. A §8.3 diz que tarefa pode ter origem em reunião, Rock ou PDI | **\[Recomendação\]** Uma única entidade `tasks` com origem e vínculo; to-do de reunião e ação de PDI viram tarefas. ADR-007 |
| C-05 | §3.3 Data versus §8.1 e §12.5 | Dois sistemas de metas paralelos: metas de scorecard (`metric_targets`) e motor de metas (`goals`, `goal_progress`) | **\[Recomendação\]** Um modelo: métrica (definição) → meta (alvo por período e responsável) → lançamentos. Scorecard vira uma visão de métricas. ADR-008 |
| C-06 | §12.1 regra 1 versus §12.10 | `performance_reviews` e `development_plans` apontam para `profiles` (identidade global), violando “toda informação operacional pertence a uma organização” | **\[Recomendação\]** Apontar para a pessoa da organização (L-01). ADR-006 |
| C-07 | §8, §3.3 People, §12.2 | Três estruturas organizacionais sem regra de precedência: departamentos/equipes, assentos do Accountability Chart e linha de gestão. A matriz fala em “Equipe” e “Departamento”; o Command Center fala em “Área” | **\[Recomendação\]** Departamento e equipe definem escopo de acesso; linha de gestão define quem avalia; assento define responsabilidade. Nenhum assento concede acesso por si só |
| C-08 | §3.2, §6, §13.2 | Perfis de acesso, cargos e funções comerciais misturados: CEO/Diretor/Gestor/Colaborador/Consultor, SDR/BDR/Closer e Super Admin/Admin/Gestor/Colaborador | **\[Recomendação\]** Separar papel de acesso (RBAC), cargo (People) e função comercial (Sales Performance). Cargo nunca concede permissão implicitamente |
| C-09 | §13.2 | Super Admin tem auditoria “global técnica” e administração global de agentes, mas a mesma seção proíbe acesso irrestrito | **\[Recomendação\]** “Técnico” = metadados (contagens, erros, custos), nunca conteúdo. Conteúdo só com concessão temporária |
| C-10 | §9.3 versus §10.2 | Notificação pode rodar sem aprovação, mas o nível 3 de autonomia só permite ações “reversíveis”. Notificação não é reversível, e o PRD não separa notificação interna de comunicação externa | **\[Recomendação\]** Classificar cada ação por reversibilidade e alcance (ver seção 7) |
| C-11 | §10.6 versus §10.5 | Agentes “respeitam as permissões dos usuários”, mas os casos 2, 3 e 4 são disparados por eventos, sem usuário | **\[Recomendação\]** Identidade de execução explícita para agentes (ver seção 7) |
| C-12 | §11.1 versus missão | Redis aparece na stack de referência; a missão diz “quando necessário”. Temporal aparece na stack, mas “não no MVP” | **\[Recomendação\]** Nem Redis nem Temporal no MVP; fila em Postgres (seção 4) |
| C-13 | §5.1 | Soma dos pesos = 1, mas “conta sem dados = sem classificação”. Não há regra para dados parciais | **\[Recomendação\]** Cobertura mínima configurável (ex.: 70% do peso com dados); abaixo disso, “sem classificação”; acima, pesos renormalizados e cobertura exibida |
| C-14 | §10.1 versus §10.3 | Catálogo com 10 agentes; diagrama do orquestrador com 5, com nomes diferentes (“Sales Agent” versus “Sales Manager Agent”) | Corrigir no registro de agentes |
| C-15 | §11.3 versus §3.1 | 15 módulos de código para 10 domínios, sem mapeamento; Command Center não tem módulo | Tabela de mapeamento domínio → módulo no documento de arquitetura |
| C-16 | §2 versus §23 e §17.2 | “Web responsiva” versus “desktop-first”; e domínio `app.hypeconsultorias.com.br` para um SaaS que deve ser vendido independentemente da consultoria | **\[Recomendação\]** Desktop-first com uso móvel para consulta. **\[Pendente\]** D-09 domínio próprio da marca |

## 4. Análise da arquitetura

Concordo com o monólito modular sobre Next.js, Supabase e Vercel para o MVP. O ponto fraco não é a stack, é o que o PRD não decide: por onde os dados passam, onde ficam as transações e onde rodam processos longos. Essas três decisões precisam virar ADR antes do primeiro código.

### 4.1 O que se mantém

- **\[Recomendação\]** Monólito modular em um repositório, com módulos de domínio que só conversam por interfaces internas e eventos. Microsserviços agora multiplicariam custo sem benefício.
- **\[Recomendação\]** Supabase para Postgres, Auth (com MFA), Storage e Realtime pontual. PostgreSQL com RLS como última linha de defesa do isolamento.
- **\[Recomendação\]** Vercel para a aplicação web. Tailwind, shadcn/ui, Zod, React Hook Form, Vitest, Playwright, pgTAP e Sentry são escolhas adequadas e de baixo custo de manutenção.
- **\[Recomendação\]** Banco compartilhado com `organization_id` em todas as tabelas, inclusive tabelas filhas. Isso mantém aberta a opção de mover um cliente Enterprise para um projeto dedicado no futuro.

### 4.2 Decisão crítica: caminho de acesso a dados (ADR-003)

O PRD mistura duas abordagens: o navegador consultando o Supabase direto sob RLS (exemplo SQL da §19) e “Application Services” no servidor (§11.2). Elas têm consequências diferentes.

- **\[Recomendação\]** Toda escrita passa por comandos de domínio no servidor (Server Actions ou Route Handlers). Motivo: regras de negócio, auditoria e o evento de outbox precisam ser gravados na mesma transação, e isso não pode depender do cliente.
- **\[Recomendação\]** Leituras também pelo servidor, mas usando o token do usuário, para que o RLS continue valendo como segunda camada. A própria documentação do Next.js orienta centralizar autorização numa camada de acesso a dados, como o PRD já cita.
- **\[Hipótese\]** Operações que precisam de atomicidade (mover negócio + gravar histórico + gravar outbox) devem ser funções Postgres chamadas via RPC, ou executadas por conexão Postgres direta no servidor com as claims do usuário aplicadas à sessão. O cliente JavaScript do Supabase trabalha requisição a requisição e não oferece transações de várias instruções. Validar as duas opções num spike de 3 dias e decidir no ADR-003.
- **\[Recomendação\]** A chave secreta do Supabase (que ignora RLS) fica restrita a workers e tarefas administrativas, nunca em código que atenda requisição de usuário. A documentação do Supabase alerta que ela não pode ir ao navegador ([fonte](https://supabase.com/docs/guides/database/postgres/row-level-security)).

### 4.3 Processos assíncronos e de longa duração (ADR-011)

Funções na Vercel rodam por requisição: o padrão é 300 segundos e o máximo no plano Pro é 800 segundos, com 30 minutos em beta ([fonte](https://vercel.com/docs/functions/configuring-functions/duration)). Execuções de agentes, sincronizações, recálculo de métricas e automações com espera por aprovação não cabem nesse modelo.

- **\[Recomendação\]** Padrão outbox: cada comando grava `outbox_events` na mesma transação. Um despachante move os eventos para uma fila.
- **\[Recomendação\]** Fila em Postgres com Supabase Queues (extensão pgmq), que oferece entrega garantida, entrega única dentro de uma janela de visibilidade e arquivamento ([fonte](https://supabase.com/docs/guides/queues)). Agendamentos com pg\_cron. Isso dispensa Redis no MVP.
- **\[Hipótese\]** Consumidores rodando num worker Node de longa duração fora da Vercel (container simples) ou em funções acionadas por agenda. Escolher no spike, atrás de uma interface `JobRunner` que permita trocar por Temporal ou Vercel Workflows depois sem reescrever os domínios.
- **\[Recomendação\]** Idempotência por chave de evento em toda ação com efeito colateral, como o PRD já exige.

### 4.4 Outros pontos de arquitetura

| Tema | Situação no PRD | Posição |
| --- | --- | --- |
| Redis | Na stack de referência | **\[Recomendação\]** Fora do MVP. Entra só com medição de gargalo (cache ou rate limit) |
| Temporal | “Não necessário no MVP” | **\[Recomendação\]** Concordo. Reavaliar quando houver workflows com espera humana de dias |
| Relatórios e Command Center | Consultas diretas ao banco transacional | **\[Recomendação\]** Snapshots e lançamentos de métricas calculados por workers; dashboards leem dados já agregados |
| Realtime | Citado como recurso do Supabase | **\[Recomendação\]** Só onde agrega valor (reunião semanal ao vivo, notificações). Não como padrão de toda tela |
| Região | Não tratada | **\[Hipótese\]** Banco e funções na região de São Paulo, para latência e para simplificar a narrativa LGPD. Confirmar disponibilidade e preço no plano escolhido |
| Credenciais de integrações | `integration_credentials` “protegidas” | **\[Recomendação\]** Cifrar com o Vault do Supabase ou KMS; nunca em coluna de texto legível por RLS |
| Ambientes | Não tratados | **\[Recomendação\]** Três projetos Supabase (dev, staging, prod), migrations versionadas via CLI no GitHub, pgTAP e testes de isolamento obrigatórios no CI antes de qualquer deploy |
| Site público | Mesmo app Next.js | **\[Recomendação\]** Pode ficar no mesmo repositório, mas em subdomínio separado da aplicação, sem compartilhar cookies de sessão |
| Camada de IA | “Abstração de provedores” | **\[Recomendação\]** Interface própria fina (gerar, chamar ferramenta, embeddings) com adaptadores por provedor e medição de custo por execução |

### 4.5 Mapa de módulos

**\[Recomendação\]** Resolver C-15 com três camadas: `core` (tenant, identidade, autorização, auditoria, eventos, jobs, notificações, arquivos, entitlements), `domains` (organização e pessoas, métricas e metas, execução, CRM, carteiras, performance, conhecimento) e `capabilities` transversais (automações, agentes, integrações, billing). O Command Center não é domínio: é uma camada de leitura sobre métricas e eventos dos outros módulos. Módulos de domínio não importam tabelas uns dos outros; leem por serviços de consulta e reagem a eventos.

*Diagram: Toda escrita passa pelo servidor e o banco isola cada organização (Arquitetura-alvo do MVP · Recomendação)*

O navegador só fala com o Next.js. Os serviços de domínio checam a autorização e gravam regra, auditoria e evento numa só transação, sob o token do usuário. Processos longos saem da requisição pela fila e rodam no worker, o único lugar com a chave que ignora o RLS.

## 5. Análise do banco relacional

As regras de modelagem da §12.1 e §12.11 estão certas (organização em tudo, `NUMERIC` para dinheiro, `timestamptz`, histórico sem sobrescrita, fórmulas versionadas). O problema é que o modelo listado não as cumpre em cinco pontos estruturais, e cerca de 125 das \~150 tabelas citadas ainda não têm colunas, chaves nem índices.

### 5.1 Problemas estruturais

1. **Pessoa versus usuário (L-01, C-06).** **\[Recomendação\]** Criar `org_people` (pessoa na organização: nome, cargo, departamento, gestor, situação de vínculo, `user_id` opcional). `organization_members` continua sendo o vínculo de acesso. Avaliações, PDIs, assentos, metas individuais e scorecards por função apontam para `org_people`, nunca para `profiles`.
2. **Integridade entre organizações não é aplicada.** O SQL da §19 declara `unique (organization_id, id)`, mas nenhuma FK usa esse par. `contacts.owner_id` referencia `profiles` e aceita um responsável de outra organização. **\[Recomendação\]** Toda FK entre tabelas de tenant é composta e inclui `organization_id` (exemplo abaixo).
3. **Relações polimórficas sem integridade.** `tasks` (“entidade relacionada”), `notes`, `activities`, `record_history` e `custom_property_values` apontam para “qualquer registro”. Um par `entity_type` + `entity_id` não tem FK. **\[Recomendação\]** Para alvos poucos e conhecidos, uma coluna FK por alvo com `check` de exatamente um preenchido; para alvos muitos, tabelas de vínculo por alvo. ADR-010.
4. **Entidades duplicadas (C-04, C-05).** Unificar tarefas e unificar métricas e metas, como descrito na seção 3.
5. **Nome em conflito.** `subscriptions` (contrato recorrente do cliente final, em Portfolio) e `organization_subscriptions` (assinatura do SaaS). **\[Recomendação\]** Renomear a primeira para `customer_contracts` e movê-la para o CRM (L-16).

### 5.2 Exemplo corrigido da fundação

```sql
-- Responsável precisa ser membro da MESMA organização
create table public.contacts (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  owner_user_id   uuid,
  full_name       text not null,
  email           citext,
  lifecycle_stage text not null default 'lead',
  custom_fields   jsonb not null default '{}',
  created_by      uuid not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  archived_at     timestamptz,
  unique (organization_id, id),
  foreign key (organization_id, owner_user_id)
    references public.organization_members (organization_id, user_id),
  foreign key (organization_id, created_by)
    references public.organization_members (organization_id, user_id)
);

-- Política: função em schema NÃO exposto pela API, search_path vazio,
-- chamada dentro de (select ...) para ser avaliada uma vez por consulta
create policy contacts_select on public.contacts
for select to authenticated
using ( organization_id in (select private.current_user_org_ids()) );
```

As orientações de política seguem a documentação do Supabase: funções `security definer` nunca em schema exposto, `search_path` fixado e chamadas envolvidas em `select` para cache por instrução ([RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [desempenho de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security-performance)).

### 5.3 Tabelas que faltam

| Domínio | Tabelas ausentes | Motivo |
| --- | --- | --- |
| Identidade e organização | `org_people`, `reporting_lines` (ou `manager_person_id` com histórico), `position_history`, `access_grants` (suporte e consultor) | L-01, L-04, C-07 |
| Calendário | `org_calendars`, `periods` (semana, trimestre, ano fiscal) | L-08 |
| Métricas | `metric_definitions` (+ versões), `metric_values` em substituição a `metric_entries`/`goal_progress` | L-02, C-05 |
| CRM | `contact_companies` (N:N com papel), `deal_stage_history`, `lost_reasons`, `customer_contracts`, `contract_items`, `tags`, `attachments` | L-09, L-10, L-16 |
| Conhecimento | `documents`, `document_versions`, `document_chunks` (com vetor), `playbooks` | L-14 |
| Command Center | `dashboards`, `dashboard_widgets`, snapshots periódicos | L-15 |
| Plataforma | `entitlements` (recurso por organização), `feature_flags`, `notification_preferences`, `files`, `import_jobs`, `export_jobs` | L-20 a L-23 |
| IA | `action_proposals` (unifica aprovações de agentes e automações), `agent_tool_calls`, `ai_provider_configs` | Seção 7 |
| LGPD | `processing_activities`, `data_subject_requests`, `legal_holds` | L-18 |

### 5.4 Decisões de modelagem que proponho como padrão

| Tema | **\[Recomendação\]** |
| --- | --- |
| Campos personalizados (L-11) | Coluna `custom_fields jsonb` em cada entidade extensível, validada no servidor contra `custom_property_definitions` (tipo, obrigatoriedade, opções). Índices de expressão criados sob demanda para campos filtráveis. Troca o EAV da §12.3, que complica relatórios |
| Lead versus contato | Lead é um estágio de ciclo de vida do contato, não uma tabela. Evita conversão e duplicação |
| Estados | `text` com `check` (como no PRD) ou tabelas de referência quando a organização puder configurar. Evitar tipos `enum` do Postgres, que são difíceis de alterar |
| Auditoria | Duas camadas: trigger append-only genérica para “quem mudou o quê” (conformidade) e eventos de domínio para histórico de negócio (ex.: `deal_stage_history`). ADR-012 |
| Exclusão | `archived_at` como padrão para dados de negócio; exclusão física só por fluxo LGPD, com registro |
| Histórico de métricas | Lançamentos imutáveis; correção é nova linha com `supersedes_id` e motivo |
| Moeda | `currency char(3) default 'BRL'` em todo valor monetário desde já (L-24) |
| Colunas padrão | `organization_id`, `created_by`, `created_at`, `updated_at` e `archived_at` em toda tabela de negócio |
| Crescimento | Particionar por tempo `audit_logs`, `agent_messages`, `activities` e `metric_values` quando os volumes de L-17 justificarem |

Com essas correções, o dicionário de dados completo (colunas, tipos, chaves e índices) passa a ser o artefato central da Etapa 0, antes de qualquer migration além da fundação.

## 6. Análise do modelo de permissões (RBAC + ABAC)

O princípio está correto, mas a matriz da §13.2 não é implementável: termos como “Parcial”, “Configurável”, “Escopo autorizado” e “Equipe autorizada” não têm definição, não existe catálogo de permissões e dados sensíveis de pessoas usam o mesmo mecanismo que dados de CRM. Proponho um modelo em três eixos.

### 6.1 Os três eixos

1. **Ação (RBAC).** **\[Recomendação\]** Catálogo fixo de permissões no formato `dominio.recurso.acao` (ex.: `crm.deal.update`, `execution.rock.create`, `people.review.read`). Papéis são conjuntos de permissões, criados a partir de modelos da plataforma e ajustáveis por organização.
2. **Escopo (ABAC).** **\[Recomendação\]** Cada concessão carrega um escopo: `own` (sou responsável ou criador), `team` (minhas equipes), `department` (meu departamento e subárvore), `reports` (minha linha de gestão direta e indireta) ou `org`. Cada recurso declara quais colunas definem o escopo (ex.: negócio: `owner_user_id`, `team_id`).
3. **Sensibilidade.** **\[Recomendação\]** Dados de pessoas (avaliações, PDI, notas de 1:1, notas privadas, gravações) têm regras próprias que nenhum papel amplo sobrepõe. Exemplo: nota privada só é vista pelo autor; avaliação é vista pelo avaliado, pelo avaliador, pela linha de gestão e por quem tiver `people.review.read` com escopo explícito. “Admin da empresa” não vê automaticamente.

### 6.2 Onde cada regra é aplicada

| Camada | Aplica | Motivo |
| --- | --- | --- |
| RLS no Postgres | Isolamento por organização, escopo de linhas e regras de sensibilidade | Última defesa; vale mesmo se o servidor errar |
| Serviços no servidor | Permissão de ação, regras de transição, campos editáveis, aprovações | Regras ricas e mensagens de erro úteis |
| Interface | Esconder botões e menus | Só experiência, nunca segurança |

- **\[Recomendação\]** O escopo visível de cada usuário (equipes, subárvore de departamentos, linha de gestão) fica numa tabela pré-calculada, mantida por triggers quando a estrutura muda. As políticas consultam essa tabela por funções `security definer` no schema privado. Recalcular árvores dentro de cada política seria lento.
- **\[Recomendação\]** Não colocar permissões por organização dentro do JWT. O Supabase permite adicionar claims com o Custom Access Token Hook, mas o token só reflete mudanças quando é renovado, e um usuário de várias organizações teria um token grande e desatualizado. Consultar o banco, com cache por instrução via `select`.
- **\[Recomendação\]** Dados de autorização nunca em `user_metadata`, que o próprio usuário pode alterar ([fonte](https://supabase.com/docs/guides/database/postgres/row-level-security)).
- **\[Recomendação\]** MFA obrigatório para papéis administrativos, verificado também no banco com políticas restritivas que exigem `aal2` no token, como a documentação do Supabase exemplifica.

### 6.3 Hype dentro dos clientes (L-04, C-09)

- **\[Recomendação\]** Consultor Hype entra na organização cliente como membro, convidado pelo admin do cliente, com papel “Consultor externo” e data de expiração. Isso usa o mesmo mecanismo de todo mundo e deixa a decisão com o cliente (controlador dos dados).
- **\[Recomendação\]** Suporte da plataforma usa `access_grants`: pedido com motivo, aprovação do admin do cliente (ou procedimento de emergência registrado), escopo, validade máxima de 72 horas e registro de toda leitura. Super Admin sem concessão ativa vê apenas metadados.
- **\[Pendente\]** D-06: a Hype quer ver dados de clientes de consultoria sem convite do cliente em algum cenário? Se sim, isso precisa estar no contrato e no modelo de LGPD.

### 6.4 Formato da matriz definitiva

A matriz da §13.2 deve ser substituída por uma matriz recurso × ação × papel, com o escopo padrão em cada célula. Exemplo do formato:

| Recurso.ação | Admin empresa | Gestor | Colaborador | Consultor externo |
| --- | --- | --- | --- | --- |
| `crm.deal.read` | org | team | own | org (leitura) |
| `crm.deal.update` | org | team | own | nenhum |
| `execution.rock.update` | org | department | own | nenhum |
| `people.review.read` | nenhum por padrão | reports | own (como avaliado) | nenhum |
| `people.private_note.read` | nenhum | nenhum | autor | nenhum |
| `admin.audit.read` | org | nenhum | nenhum | nenhum |

**\[Recomendação\]** Essa matriz fica em arquivo versionado (YAML ou TypeScript) e gera três coisas: o seed de papéis, a verificação no servidor e a suíte de testes pgTAP com cenários positivos e negativos para cada célula. Assim a matriz não diverge do código.

## 7. Análise da arquitetura de agentes de IA

Os princípios do PRD são bons e raros em documentos desse tipo: nada de chatbot com acesso irrestrito, aprovação humana, conteúdo importado tratado como não confiável e proibição de decisões automáticas sobre pessoas. O que falta é transformar princípios em contrato técnico. E o catálogo de 10 agentes é grande demais para começar: a maior parte do valor descrito nos casos de uso vem de regras determinísticas, não de modelos de linguagem.

### 7.1 Princípio central: regras detectam, IA explica

**\[Recomendação\]** O caso 3 (Rock em risco: sem atualização, prazo próximo, dependências abertas) é uma regra SQL, não um agente. O mesmo vale para boa parte dos casos 2 e 4. Detectar com regras é barato, auditável e não alucina. O modelo entra para explicar o desvio, cruzar contexto e redigir a recomendação, sempre citando os registros que usou. Isso também atende à regra “a IA não poderá inventar motivos” da §5.2.

### 7.2 Agente é configuração, não código

**\[Recomendação\]** Um único runtime de agentes. Cada agente é um registro versionado com instruções, lista de ferramentas permitidas, escopo, nível máximo de autonomia, modelo e orçamento. Os 10 agentes do catálogo viram configurações sobre o mesmo motor, lançadas aos poucos. Isso reduz o custo de criar o 11º agente para quase zero.

### 7.3 Ferramentas são os mesmos serviços da interface

- **\[Recomendação\]** Toda ferramenta de agente é um comando ou consulta de domínio já existente, com esquema Zod de entrada e saída, checagem de permissão e auditoria. O agente nunca escreve SQL livre e nunca acessa tabelas diretamente.
- **\[Recomendação\]** Cada ferramenta tem uma classe de risco, que limita o nível de autonomia:

| Classe | Exemplos | Autonomia máxima |
| --- | --- | --- |
| Leitura | Consultar pipeline, ler Rocks | Nível 3 (autônomo) |
| Escrita interna reversível | Criar tarefa, sugerir Issue, rascunho | Nível 3, dentro de limites por execução |
| Notificação interna | Avisar responsável no app | Nível 3, com limite de frequência |
| Escrita interna sensível | Alterar meta, responsável, Health Score manual | Nível 2 (aprovação) |
| Comunicação externa | E-mail ou WhatsApp para cliente final | Nível 2, sempre |
| Dados de pessoas | Avaliação, PDI, carreira | Nível 1 ou 2; decisão final sempre humana |

### 7.4 Identidade de execução (C-11)

- **\[Recomendação\]** Execução iniciada por usuário: o agente opera com a interseção entre as permissões do usuário e as ferramentas do agente. Nunca mais do que o usuário poderia fazer.
- **\[Recomendação\]** Execução iniciada por evento ou agenda: o agente opera com uma identidade de serviço da organização, com escopo configurado por um admin e registrado. As propostas geradas vão para um responsável humano, que aprova com as próprias permissões. Nenhuma execução usa a chave que ignora RLS para ler dados de negócio.
- **\[Recomendação\]** Agentes não chamam outros agentes diretamente (caso 1 da §10.5). O orquestrador encadeia, com profundidade máxima (ex.: 2) e sem ampliar permissões.

### 7.5 Propostas de ação como entidade única

**\[Recomendação\]** Criar `action_proposals`, compartilhada por agentes e automações: ação, carga útil exata, diferença em relação ao estado atual, quem propôs, quem pode aprovar, validade, resultado. Na execução, as permissões e o estado do registro são verificados de novo, porque podem ter mudado desde a proposta. Substitui `agent_approvals` e a aprovação implícita do motor de automações.

### 7.6 Lacunas específicas de IA

| Tema | O que falta | Posição |
| --- | --- | --- |
| Dados enviados ao provedor | Minimização, retenção no provedor, uso para treino | **\[Recomendação\]** Contrato com retenção mínima e sem uso para treino; mascarar dados pessoais quando a tarefa não precisa deles |
| Transferência internacional | Base legal (L-19) | **\[Pendente\]** Parecer jurídico. A ANPD regulamentou transferência internacional em 2024; confirmar as cláusulas exigidas |
| Custo | Orçamento por organização e por execução | **\[Recomendação\]** Medir tokens por execução, limite rígido por organização ligado aos créditos do plano, alerta em 80% |
| Avaliação | Como medir qualidade e evitar regressão | **\[Recomendação\]** Conjunto de casos de referência por agente; toda nova versão roda contra ele antes de publicar; nota humana nas recomendações |
| Conhecimento (RAG) | Modelo de documentos e permissões de busca | **\[Recomendação\]** pgvector com `organization_id` e visibilidade em cada trecho; a busca filtra por permissão antes da similaridade |
| Gravações e transcrições | Consentimento e transparência | **\[Pendente\]** Política de gravação e aviso aos participantes; depende da origem das ligações (L-13) |
| Injeção de instruções | Já citada na §16.3 | **\[Recomendação\]** Conteúdo vindo de documento, e-mail ou transcrição nunca pode, sozinho, desencadear ação externa; exige aprovação |

### 7.7 Sequência recomendada

1. MVP: nenhum agente autônomo. Alertas por regra e, no máximo, um resumo assistido (ex.: preparação da reunião semanal) em nível 1.
2. Primeira entrega de IA: runtime, ferramentas, propostas e 2 a 3 agentes (Execução/EOS, Gestão comercial, Carteira).
3. Demais agentes como configurações, conforme uso e qualidade medidos.

## 8. Proposta de documentação técnica definitiva

A estrutura da §22 é um bom ponto de partida; proponho completar com glossário, ADRs, especificações por módulo num formato fixo e um `CLAUDE.md` que diga ao Claude Code onde buscar cada decisão. A regra de ouro: uma especificação está pronta quando duas pessoas diferentes, lendo-a, implementariam a mesma coisa.

### 8.1 Estrutura no repositório

```text
docs/
├── 00-governance/
│   ├── glossary.md            # termos oficiais pt-BR/en, nomes neutros (sem marcas EOS)
│   ├── decision-log.md        # índice de decisões: aprovada / recomendação / hipótese / pendente
│   └── adr/                   # ADR-001 ... um arquivo por decisão
├── 01-product/
│   ├── vision.md  personas.md  mvp.md  roadmap.md  pricing-hypotheses.md
├── 02-domains/                # um diretório por domínio
│   └── <dominio>/
│       ├── spec.md            # formato fixo (8.3)
│       ├── stories.md         # histórias + critérios Dado/Quando/Então
│       ├── rules.md           # regras de negócio numeradas (RN-<DOM>-001)
│       ├── states.md          # máquinas de estado em Mermaid
│       └── events.md          # eventos emitidos e consumidos
├── 03-architecture/
│   ├── system-architecture.md  module-map.md  data-access.md
│   ├── jobs-and-queues.md      integrations/<sistema>.md
├── 04-data/
│   ├── erd/<dominio>.mmd       # ERD por domínio + ERD de contexto
│   ├── data-dictionary.md      # tabela, coluna, tipo, nulo, FK, índice, regra, sensibilidade
│   └── metric-catalog.md       # cada métrica: fórmula, fonte, período, dono
├── 05-security/
│   ├── permission-matrix.yaml  # fonte única: gera seed, checagens e testes
│   ├── rls-patterns.md  tenancy.md  support-access.md
│   ├── lgpd/ (ropa.md, retention.md, dsr-flow.md, international-transfer.md)
│   └── incident-response.md
├── 06-ai/
│   ├── agent-registry.md  tool-catalog.md  risk-classes.md
│   ├── proposals-and-approvals.md  evaluations.md  cost-policy.md
├── 07-ux/
│   ├── design-system.md  navigation.md  screens/<tela>.md
└── 08-engineering/
    ├── setup.md  conventions.md  testing.md  environments.md  release.md
CLAUDE.md                       # como o Claude Code deve usar docs/, o que nunca fazer
```

### 8.2 ADRs iniciais

| ADR | Decisão | Status sugerido |
| --- | --- | --- |
| ADR-001 | Monólito modular em Next.js, camadas core/domains/capabilities | Recomendação pronta para aprovar |
| ADR-002 | Supabase (Postgres, Auth, Storage) como base | Recomendação pronta para aprovar |
| ADR-003 | Caminho de acesso a dados e transações | Depende de spike |
| ADR-004 | Multi-tenancy compartilhado + RLS + FKs compostas | Recomendação pronta para aprovar |
| ADR-005 | Autorização em três eixos (ação, escopo, sensibilidade) | Recomendação pronta para aprovar |
| ADR-006 | Pessoa da organização separada de usuário | Recomendação pronta para aprovar |
| ADR-007 | Entidade única de tarefas | Recomendação pronta para aprovar |
| ADR-008 | Motor único de métricas e metas | Precisa de especificação detalhada |
| ADR-009 | Campos personalizados em JSONB com registro de definições | Recomendação |
| ADR-010 | Relações polimórficas | Recomendação |
| ADR-011 | Outbox, fila em Postgres e workers | Depende de spike |
| ADR-012 | Auditoria em duas camadas | Recomendação |
| ADR-013 | Runtime de agentes, ferramentas, classes de risco e propostas | Recomendação |
| ADR-014 | Provedores de IA e política de dados | Pendente (D-07) |
| ADR-015 | Nomenclatura e propriedade intelectual EOS | Pendente (D-04) |
| ADR-016 | Billing, entitlements e feature flags | Pendente (D-08) |
| ADR-017 | Acesso de consultor e suporte | Pendente (D-06) |
| ADR-018 | Região e residência de dados | Hipótese a confirmar |

### 8.3 Formato fixo de especificação por módulo

Cada `spec.md` só é considerado pronto para o Claude Code quando tiver todas as seções abaixo preenchidas:

1. Problema, usuários e resultado esperado.
2. Escopo e fora de escopo.
3. Entidades com referência ao dicionário de dados.
4. Regras de negócio numeradas.
5. Máquinas de estado.
6. Linhas da matriz de permissões afetadas.
7. Eventos emitidos e consumidos, e impacto em outros módulos.
8. Telas e estados (vazio, carregando, erro, sem permissão).
9. Histórias com critérios de aceite Dado/Quando/Então, incluindo cenários negativos de permissão.
10. Casos de teste obrigatórios (unitário, RLS, ponta a ponta).
11. Riscos e pontos pendentes.

Exemplo de critério no nível esperado: “Dado um gestor da equipe A, quando ele tenta abrir um negócio da equipe B pela URL, então recebe 404 (não 403, para não revelar existência) e a tentativa é registrada na auditoria.”

## 9. Plano de desenvolvimento por entregas

Proponho reordenar o roadmap do PRD em duas direções: trazer a camada de execução (o diferencial) para antes do CRM completo, e dar a cada entrega um critério de saída verificável, usado pela própria Hype antes de qualquer cliente. O MVP comercializável fica pronto ao fim da E4, estimado entre 20 e 28 semanas.

**\[Hipótese\]** Estimativas para 2 a 3 desenvolvedores experientes usando Claude Code, mais uma pessoa de produto e design em tempo parcial. Com equipe diferente, refazer (L-26).

| Entrega | Escopo | Critério de saída | Estimativa |
| --- | --- | --- | --- |
| E0 Especificação | Respostas às decisões D-01 a D-10; ADRs 001 a 012; glossário; dicionário de dados de E1 a E4; matriz de permissões; specs de E1 a E3 no formato 8.3; protótipos das 6 telas centrais; spikes de ADR-003 e ADR-011 | Todas as specs de E1 a E3 passam no teste “duas pessoas, mesma implementação” | 3 a 4 semanas |
| E1 Fundação | Repositório, CI, 3 ambientes; login, convite, recuperação, MFA; organizações, membros, pessoas, departamentos, equipes, linha de gestão; papéis e escopos; RLS com suíte pgTAP; auditoria; outbox e fila; entitlements básicos; casca do design system | 100% das tabelas com RLS; zero acesso cruzado nos testes; revisão de segurança interna sem achado crítico | 4 a 6 semanas |
| E2 Execução | Calendário e períodos; motor de métricas (lançamento manual); scorecards; metas; prioridades trimestrais com marcos; tarefas unificadas; issues; reunião semanal (pauta, to-dos, issues, registro); visão estratégica em formato próprio | A Hype conduz 4 reuniões semanais seguidas só no produto | 5 a 7 semanas |
| E3 CRM essencial | Contatos, empresas (N:N), negócios, pipelines, histórico de etapas, atividades, motivos de perda, campos personalizados, importação CSV, deduplicação por e-mail e documento; métricas automáticas do CRM alimentando scorecards | Pipeline da Hype migrado e operado no produto por 2 semanas; scorecard comercial preenchido sem digitação | 5 a 7 semanas |
| E4 Comercialização mínima | Assistente de onboarding com modelos por segmento; planos e entitlements; cobrança (pode ser semiautomática no piloto); acesso de consultor e suporte; LGPD mínima (aviso, DPA, exportação, pedido de exclusão, retenção); site público; observabilidade e backups testados | 3 a 5 clientes piloto pagantes ativos; restauração de backup testada | 3 a 4 semanas |
| E5 Performance e pessoas | Scorecard por função (SDR, BDR, closer, gestor); competências; ciclos de avaliação; PDI; 1:1; coaching; trilhas; contestação; regras de sensibilidade | Ciclo completo de avaliação rodado na Hype com auditoria de acesso | 6 a 8 semanas |
| E6 Carteiras | Contratos de clientes; Health Score configurável e explicável; riscos; renovações; expansão | Health Score com cobertura e evidências em 100% das contas ativas da Hype | 4 a 6 semanas |
| E7 Automações | Regras sobre eventos; ações; propostas e aprovações; logs; limites por organização | Teste de execução duplicada e de falha sem efeito colateral repetido | 4 a 6 semanas |
| E8 IA | Runtime, catálogo de ferramentas, classes de risco, custos, avaliações; 2 a 3 agentes; base de conhecimento com busca semântica | Taxa de aprovação de recomendações medida; zero ação fora de política nos testes | 6 a 8 semanas |
| E9 Integrações e enablement | HubSpot conforme D-02, e-mail, calendário, WhatsApp; playbooks; certificações | Sincronização com tratamento de conflito e reprocessamento | 6 a 10 semanas |

E5 a E9 podem ser reordenadas conforme o que os pilotos pedirem. A única ordem fixa é E0 → E1 → (E2 e E3) → E4, e E7 antes de E8, porque os agentes reutilizam propostas e fila das automações.

## 10. Definição do MVP comercializável

**\[Recomendação\]** O MVP é a camada de execução semanal ligada a um CRM enxuto: a empresa define prioridades e metas, opera o pipeline, e o scorecard comercial se preenche sozinho a partir do CRM para a reunião semanal. Esse elo “estratégia → indicador → reunião → tarefa”, com dado comercial real, é o que nenhum CRM sozinho e nenhuma ferramenta de reuniões sozinha entrega. É a prova mínima de “Turn strategy into execution”.

### 10.1 Por que não o “Hype Foundation” da §24

Um MVP de site, SaaS, CRM e organograma compete com CRMs maduros e baratos, sem o diferencial. Um MVP só de execução compete com ferramentas especializadas em EOS já estabelecidas (como Ninety e Bloom Growth) e esbarra em propriedade intelectual. A interseção dos dois é onde o Hype Revenue OS não tem concorrente direto óbvio. **\[Hipótese\]** Validar essa leitura com 8 a 10 entrevistas com clientes da consultoria durante a E0.

### 10.2 Dentro e fora do MVP

| Dentro (E1 a E4) | Fora (pós-MVP) |
| --- | --- |
| Multiempresa seguro, MFA, papéis e escopos | SSO e recursos Enterprise |
| Estrutura organizacional e pessoas | Avaliações, PDI, carreira, coaching (E5) |
| Métricas, scorecards, metas, prioridades trimestrais | Health Score e carteiras (E6) |
| Tarefas unificadas, issues, reunião semanal | Construtor visual de automações (E7) |
| CRM essencial com importação CSV | Integrações HubSpot, WhatsApp, calendário (E9) |
| Métricas automáticas a partir do CRM | Agentes de IA autônomos (E8) |
| Alertas por regra e notificações no app e por e-mail | Análise de chamadas e transcrições |
| Onboarding com modelos, planos, cobrança, LGPD mínima | Forecast avançado, dashboards personalizáveis |
| Command Center fixo (não configurável) | Aplicativo móvel nativo |

### 10.3 Critérios de aceite do MVP

- Uma nova empresa sai do cadastro até a primeira reunião semanal em menos de 1 dia, sem ajuda da equipe Hype (**\[Hipótese\]** de meta).
- Scorecard comercial com pelo menos 5 métricas calculadas do CRM, com histórico imutável e correção rastreável.
- Toda tarefa criada numa reunião aparece na lista do responsável e no item de origem (prioridade, issue ou negócio).
- Zero acesso cruzado entre organizações nos testes automatizados e na revisão de segurança.
- Exportação completa dos dados da organização e pedido de exclusão funcionando.
- Hype Operations usando o produto como única ferramenta de gestão semanal e de pipeline por pelo menos 4 semanas antes do primeiro piloto pago.

### 10.4 Alternativa a considerar (D-01)

Em vez de CRM próprio no MVP, integrar com o CRM que o cliente já usa (ex.: HubSpot) e vender só a camada de execução e inteligência. Vantagem: menor atrito de adoção. Desvantagem: sincronização bidirecional confiável é mais cara que um CRM enxuto, e Health Score e Sales Performance ficam dependentes de dados de terceiros. Recomendo o CRM próprio enxuto com importação, e integração de leitura do HubSpot como primeira integração pós-MVP.

## 11. Decisões pendentes

Dez decisões são suas e destravam a E0. As quatro primeiras afetam o modelo de dados e precisam vir primeiro.

| ID | Decisão | Minha recomendação | Bloqueia |
| --- | --- | --- | --- |
| D-01 | MVP com CRM próprio enxuto ou integrado ao CRM do cliente | CRM próprio enxuto + importação | E3, modelo de CRM |
| D-02 | Papel do HubSpot: migração, leitura ou sincronização bidirecional | Migração no MVP; leitura depois; bidirecional só com demanda paga | E9, L-07 |
| D-03 | Comprador e usuário principal do MVP (ex.: dono de PME B2B com time comercial de 5 a 50 pessoas) | Definir com 8 a 10 entrevistas na E0 | MVP, preço, onboarding |
| D-04 | Nomenclatura e relação com a EOS Worldwide | Nomes próprios no produto; parecer jurídico antes de usar “EOS” em material comercial; avaliar parceria | ADR-015, telas de execução |
| D-05 | Tamanho, perfil e orçamento da equipe | 2 a 3 devs + produto/design parcial | Roadmap inteiro |
| D-06 | Em que casos a Hype acessa dados de clientes | Só por convite do cliente ou concessão temporária aprovada | ADR-017, contratos |
| D-07 | Provedores de IA e política de dados | Dois provedores via abstração; contrato sem treino e com retenção mínima | E8, LGPD |
| D-08 | Gateway de pagamento, meios (cartão, Pix, boleto) e emissão de nota fiscal | Escolher na E0; cobrança semiautomática aceitável nos pilotos | E4 |
| D-09 | Domínio e marca do SaaS separados da consultoria | Domínio próprio do produto | E4, site |
| D-10 | Metas não funcionais: volumes por organização, disponibilidade, RPO e RTO | Propor números na E0 a partir da operação da Hype | ADR-018, plano Supabase |

**Respostas da Gabrielle em 19/12/2026:**

| ID | Resposta | Status |
| --- | --- | --- |
| D-01 | CRM próprio | **\[Aprovada\]** |
| D-02 | HubSpot apenas como integração futura; fora do escopo atual (nem migração) | **\[Aprovada\]** |
| D-03 | Comprador: empresas de software com time pequeno | **\[Aprovada\]** |
| D-04 | EOS como metodologia oficial | **\[Aprovada com condição\]**: uso comercial dos termos e ferramentas EOS exige licença da EOS Worldwide. Detalhes no documento de ADRs |

**D-11, 19/12/2026 \[Aprovada\]:** a Hype não buscará licença nem será EOS Implementer. O modelo EOS é a base conceitual de todo o sistema, com nomenclatura própria e sem materiais ou marcas da EOS Worldwide. Isso substitui a condição de licença da D-04 e resolve a C-02. O glossário oficial e a validação jurídica recomendada estão no [documento de ADRs](https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1).

## Resumo executivo

- O PRD é uma boa visão de produto, mas cobre cerca de um terço do que é preciso para o Claude Code implementar sem improvisar. Faltam regras, colunas, estados, permissões granulares e critérios de aceite por funcionalidade.
- Há 7 lacunas bloqueantes e 16 contradições. As mais caras: avaliações ligadas à identidade global, tarefas e metas duplicadas em várias tabelas, ausência de motor de métricas e critério de comercialização que exige o produto inteiro pronto.
- A stack (Next.js, Supabase, Vercel, monólito modular) se sustenta. Redis e Temporal saem do MVP; fila e outbox ficam no Postgres. O que precisa de decisão é o caminho de acesso a dados e onde rodam processos longos, ambos com spike.
- O banco precisa de cinco correções estruturais antes da primeira migration: pessoa separada de usuário, FKs compostas por organização, tratamento de relações polimórficas, unificação de tarefas e de métricas, e renomeação de contratos.
- Permissões em três eixos (ação, escopo, sensibilidade), com a matriz em arquivo versionado gerando seed, checagens e testes. Hype entra nos clientes só por convite ou concessão temporária.
- Agentes: regras detectam, IA explica. Um runtime único, ferramentas iguais aos serviços da interface, classes de risco, identidade de execução explícita e propostas de ação compartilhadas com automações. Nenhum agente autônomo no MVP.
- MVP comercializável: execução semanal ligada a CRM enxuto, com scorecard comercial preenchido automaticamente. Estimativa de 20 a 28 semanas até pilotos pagantes, com a Hype usando o produto antes de qualquer cliente.
- Próximo passo: você responde D-01 a D-04; eu escrevo os ADRs 001 a 008 e o dicionário de dados da Fundação.

## Fontes

- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: desempenho de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security-performance)
- [Supabase: Custom Access Token Hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook)
- [Supabase Queues](https://supabase.com/docs/guides/queues)
- [Vercel: duração máxima de funções](https://vercel.com/docs/functions/configuring-functions/duration)
- [EOS Worldwide: linguagem e marcas EOS](https://www.eosworldwide.com/blog/bts-eos-language)
