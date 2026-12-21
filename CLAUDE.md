# CLAUDE.md — Hype Revenue OS

Hype Revenue OS é o SaaS multiempresa da Hype Consultorias ("Turn strategy into execution"): estratégia, metas, prioridades trimestrais, reuniões, tarefas, CRM e pessoas no mesmo sistema. Comprador do MVP: empresas de software com time pequeno (D-03).

Este arquivo vale para toda sessão do Claude Code neste repositório. Em conflito, a ordem de precedência é: instrução explícita da Gabrielle na sessão > `docs/00-governance/decision-log.md` > ADRs > especificação do domínio > dicionário de dados > PRD original.

## 1. Regra zero: especificação antes de código

- Não escreva código de um domínio sem especificação **[Aprovado]** em `docs/02-domains/<domínio>/spec.md` e dicionário em `docs/04-data/`. Hoje só estão aprovados: **Fundação** (dicionário) e **E2 Execução** (spec + dicionário).
- Se a especificação não responde algo, pare e pergunte. Não improvise regra de negócio, coluna, estado ou permissão. Registre a dúvida como `[Pendente]` em `docs/00-governance/open-items.md`.
- Não altere decisão aprovada sem apresentar justificativa e impacto, e sem nova entrada no `decision-log.md`.
- Não invente funcionalidade de ferramentas, APIs ou bibliotecas. Na dúvida, consulte a documentação oficial e cite a fonte no PR.
- Itens `[Pendente]` bloqueiam o que dependem deles. Hoje: D-05 a D-10 e L-18 estão abertos.

## 2. Propriedade intelectual EOS (D-11) — obrigatório

A Hype **não** tem licença da EOS Worldwide e não é implementadora. O EOS é só a base conceitual. Leia `docs/00-governance/ip-eos.md`.

- Use apenas os nomes da coluna "Nome no produto" e "Código" de `docs/00-governance/glossary.md`, na UI, no código, em nomes de tabelas, rotas, eventos, testes, seeds, comentários e mensagens de commit.
- Nunca use os termos da coluna "Termo EOS a evitar" (por exemplo: Rocks, L10, Level 10, IDS, V/TO, Accountability Chart, People Analyzer, GWC, Traction, EOS, Scorecard EOS). Um lint de texto deve falhar o CI se aparecerem em `src/`, `supabase/` ou em textos de UI.
- Nunca reproduza ferramentas, formulários, planilhas, textos ou layouts da EOS Worldwide, nem os carregue numa sessão de IA (os termos deles proíbem upload em IA generativa).
- `docs/01-product/PRD-v1.0-original.md` é histórico e usa termos EOS. Ele não é fonte de nomes; o glossário prevalece.

## 3. Mapa da documentação

| Caminho | O que é | Status |
| --- | --- | --- |
| `docs/00-governance/decision-log.md` | Todas as decisões, com rótulo | Vivo |
| `docs/00-governance/adr/` | ADR-001 a ADR-008 (19/12/2026) e ADR-011 (21/12/2026) | [Aprovado] |
| `docs/00-governance/glossary.md`, `ip-eos.md` | Nomenclatura obrigatória e limites de PI | [Aprovado] D-11 |
| `docs/00-governance/open-items.md` | O que falta decidir | Vivo |
| `docs/01-product/` | PRD original, diagnóstico, MVP, roadmap | Diagnóstico, MVP e roadmap são [Recomendação] |
| `docs/02-domains/_spec-template.md` | Formato fixo de toda especificação de domínio | Usar sempre |
| `docs/02-domains/execution/spec.md` | E2: regras RN-EXE-001..062, estados, eventos, telas, histórias, testes | [Aprovado] |
| `docs/03-architecture/` | Arquitetura de sistema e revisão do modelo de dados | [Recomendação] onde rotulado |
| `docs/04-data/` | Dicionários da Fundação e da E2 | [Aprovado] |
| `docs/05-security/permission-matrix.md` / `.yaml` | 32 permissões × 4 papéis-modelo | [Aprovado]; o `.yaml` é a fonte para gerar código |
| `docs/06-ai/agents-architecture.md` | Arquitetura de agentes (E8) | [Recomendação]; fora do MVP |

Rótulos em todo documento: **[Aprovado]**, **[Recomendação]**, **[Hipótese]**, **[Pendente]**. Só [Aprovado] é contrato.

## 4. Arquitetura (ADR-001, ADR-002)

- Monólito modular em Next.js (App Router), TypeScript estrito. Camadas `src/core` (db, auth, authz, audit, events), `src/domains/<domínio>` e `src/capabilities`. Um domínio não importa o interior de outro; fronteiras checadas por lint.
- Supabase: Postgres, Auth (MFA TOTP), Storage, Queues (pgmq), pg_cron. Realtime só em casos aprovados (ex.: reunião em andamento).
- Toda mudança de esquema é migration versionada via Supabase CLI em `supabase/migrations/`. Nunca altere o banco pelo painel.

## 5. Acesso a dados (ADR-003)

- O navegador nunca escreve no banco e não lê tabelas de negócio direto. `anon` não tem grant em tabela de negócio.
- Toda escrita é um comando de domínio no servidor (Server Action ou Route Handler), com entrada validada por Zod, que grava mudança, auditoria e evento (outbox) na mesma transação.
- Caminho escolhido (21/12/2026): **opção A**, conexão Postgres direta pelo Supavisor em modo transação, Drizzle sobre postgres.js com `prepare: false`.
- O servidor executa como `authenticated` com as claims verificadas do usuário (JWT verificado por JWKS). Nunca confie em claims vindas do cliente.
- **Salvaguardas obrigatórias** (o spike provou que um `set role` sem `local` faz outra requisição agir como outro usuário):
  1. Toda consulta passa por `withUserTransaction` ou `withServiceTransaction`, que fazem `set local` de papel e claims em toda transação. `core/db` não exporta o cliente cru.
  2. É proibido `set role`, `set session`, `reset role` e `set_config(…, false)` fora de `core/db`; lint e teste no CI garantem isso.
  3. Comandos com linha disputada (reunião em andamento, contadores) são uma instrução só ou uma função SQL chamada dentro de `withUserTransaction`. Trave a linha o mais tarde possível.
  4. Teste de saúde do pool: consulta fora de transação deve ver o papel de login e claims vazias.
- A chave secreta do Supabase (secret key ou `service_role` legada) só existe no worker, via `withServiceTransaction(reason, fn)`, e cada uso é auditado. Nunca no navegador, nunca em `NEXT_PUBLIC_*`, nunca em Server Actions comuns.

## 5.1 Worker e fila (ADR-011)

- Eventos: `emit(tx, type, payload)` insere no `outbox`; um trigger copia para as filas pgmq assinantes na mesma transação. Nunca chame `pgmq.send` direto do código de domínio.
- Consumidores em TypeScript na rota interna `POST /api/worker/drain` (segredo `WORKER_CRON_SECRET`), disparada pelo pg_cron a cada 5 s, com Vercel Cron por minuto como reserva.
- Cada mensagem: `processed_events` + efeito + `pgmq.delete` na mesma transação. Efeito externo usa `outbox_id` como chave de idempotência. 5 tentativas e depois `<fila>_dlq`.
- Consumidor não depende de ordem. Job só de SQL roda direto no pg_cron. Nada de Edge Functions como worker.
- `pgmq` e `pgmq_public` não recebem grant de `authenticated` nem são expostos na Data API.

## 6. Multi-tenancy e RLS (ADR-004)

- Toda tabela de `public` tem `organization_id uuid not null`, `unique (organization_id, id)` e FKs compostas `(organization_id, x_id)`.
- RLS habilitado **e forçado** em toda tabela de `public`, com uma política por operação.
- Funções auxiliares de RLS ficam no schema `private` (não exposto), `security definer`, `set search_path = ''`, e são chamadas como `(select private.fn())` nas políticas.
- Dados de autorização nunca em `user_metadata`. A organização ativa vem de cabeçalho validado contra `organization_members`, não do JWT.
- Fora do escopo, responda 404, não 403.

## 7. Autorização (ADR-005)

- Permissão = `domínio.recurso.ação`, com escopo `own`, `team`, `department`, `reports` ou `org`, e sensibilidade.
- `docs/05-security/permission-matrix.yaml` é a fonte. Um script gera: seed de `permissions` e papéis-modelo, tipos TypeScript de `authorize()` e testes pgTAP. Não edite os gerados à mão.
- Papel com `admin.*` exige `aal2` (MFA), no servidor e em política restritiva no banco.
- Consultor externo é tipo de membro com `expires_at`; nunca recebe `admin.*` nem `people.*`.
- Acesso de suporte só por `access_grants` (até 72h), auditado.

## 8. Modelo de dados

- Pessoa (`org_people`) é separada de usuário (ADR-006). Diretório público pela view `org_people_directory`.
- Uma única tabela `tasks`, com `origin_type` e vínculos tipados (`num_nonnulls(...) <= 1`) (ADR-007).
- Um único motor de métricas: `metric_definitions` versionadas, `metric_targets`, `metric_values` imutáveis (correção via `supersedes_id` e `is_current`) (ADR-008).
- Siga os nomes de tabela e coluna dos dicionários exatamente.

## 9. Testes obrigatórios

- pgTAP por tabela: dois tenants e quatro negativos (ler, inserir, alterar, excluir da outra organização). O CI falha se uma tabela de `public` estiver sem RLS ou sem teste.
- pgTAP gerado da matriz: um positivo e um negativo por célula preenchida, um negativo por célula vazia.
- Toda regra `RN-*` da spec tem pelo menos um teste que cita o ID no nome.
- Não desative, pule ou enfraqueça teste para o CI passar.

## 10. Como trabalhar

- Comece cada tarefa citando a spec, as regras `RN-*` e as histórias `HU-*` que ela cobre.
- PRs pequenos, um comando de domínio ou uma tela por vez. A descrição do PR lista os IDs cobertos e qualquer suposição, rotulada.
- Idioma: documentação e textos de UI em português do Brasil; identificadores de código em inglês, conforme a coluna "Código" do glossário.
