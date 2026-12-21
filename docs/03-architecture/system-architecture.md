# 4. Análise da arquitetura

> Status: Recomendação; decisões formais nos ADRs · Fonte: https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb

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
