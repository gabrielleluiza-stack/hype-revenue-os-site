# ADR-001 — Monólito modular em Next.js

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026. **Decide:** a forma da aplicação e as fronteiras entre módulos.

**Contexto.** São 10 domínios que compartilham entidades (pessoa, métrica, tarefa) e uma equipe pequena. Microsserviços trariam deploys, contratos de rede e consistência distribuída sem ganho nesta fase.

**Decisão.**

1. Uma aplicação Next.js (App Router, TypeScript estrito) num único repositório, com três camadas em `src/`:
   - `core/`: tenant-context, identity, authorization, audit, events (outbox), jobs, notifications, files, entitlements, terminology;
   - `domains/`: org (estrutura e pessoas), metrics (métricas e metas), execution (prioridades, issues, reuniões, tarefas, visão), crm, portfolio, performance, knowledge;
   - `capabilities/`: automation, agents, integrations, billing.
2. Cada domínio expõe apenas `commands/`, `queries/`, `events/` e `types/` por um `index.ts` público. É proibido importar arquivos internos de outro domínio ou consultar tabelas que pertencem a outro domínio. Uma regra de lint (ex.: `eslint-plugin-boundaries` ou equivalente) faz isso falhar no CI.
3. Domínios se comunicam por consultas públicas (leitura síncrona) e por eventos de domínio (reação assíncrona).
4. O Command Center não é um domínio: é uma camada de leitura em `app/` que consome consultas públicas.

**Alternativas descartadas.** Microsserviços (custo e complexidade); monorepo com vários apps (sem necessidade antes de existir um segundo produto).

**Consequências.** Deploy único e transações locais. A disciplina de fronteiras depende de lint e de revisão. Separar um domínio no futuro continua possível porque não há acesso cruzado a tabelas.
