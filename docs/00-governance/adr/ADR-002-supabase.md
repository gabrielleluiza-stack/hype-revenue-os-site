# ADR-002 — Supabase como plataforma de dados e autenticação

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026.

**Decisão.** Usar Supabase para Postgres, Auth (e-mail e senha, MFA TOTP), Storage, Queues (pgmq), pg\_cron e Realtime pontual. Ambientes em três projetos separados (dev, staging, prod). Migrations em SQL versionadas no repositório via Supabase CLI, com testes pgTAP rodando no CI.

**Regras.**

- Nenhuma tabela de negócio é criada pelo painel. Tudo entra por migration.
- A região de São Paulo é a preferida **\[Hipótese: confirmar disponibilidade e preço no plano contratado\]**.
- A chave secreta (que ignora RLS) existe apenas no worker e em scripts administrativos.

**Alternativas descartadas.** Postgres gerenciado com Auth próprio (mais trabalho de segurança e manutenção); Firebase (modelo não relacional, incompatível com o produto).

**Consequências.** O Auth fica acoplado ao Supabase, um acoplamento aceitável. Sair do Supabase exigiria migrar usuários e reescrever as funções `auth.*` usadas no RLS, por isso essas chamadas ficam concentradas em funções do schema `private`.
