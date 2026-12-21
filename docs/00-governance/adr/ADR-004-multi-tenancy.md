# ADR-004 — Multi-tenancy em banco compartilhado com RLS

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026.

**Decisão.**

1. Um banco, schema `public` para tabelas de negócio, `private` para funções auxiliares (não exposto pela API), `audit` para auditoria.
2. Toda tabela de negócio tem `organization_id uuid not null`, inclusive tabelas filhas (desnormalização deliberada para RLS simples e índices eficientes).
3. Toda tabela de negócio tem `unique (organization_id, id)`. Toda FK entre tabelas de tenant é composta: `foreign key (organization_id, x_id) references x (organization_id, id)`. Isso torna impossível, no banco, ligar registros de organizações diferentes.
4. RLS habilitado e forçado (`force row level security`) em toda tabela de `public`. Políticas separadas por operação (select, insert, update, delete).
5. A organização ativa da sessão vem de um cabeçalho validado no servidor e é conferida contra `organization_members`. Não fica no JWT.
6. A Hype Operations é uma organização comum, marcada com `is_platform_owner = true`. Ela não tem nenhum privilégio de dados sobre outras organizações.

**Testes obrigatórios.** Para cada tabela, pgTAP com dois tenants e quatro cenários negativos (ler, inserir, alterar e excluir dados da outra organização). O CI falha se alguma tabela de `public` estiver sem RLS ou sem teste.

**Consequências.** Toda consulta filtra por `organization_id` (índice composto começando por ele). Clientes Enterprise com exigência de isolamento físico poderão ser movidos para um projeto dedicado no futuro, sem mudar o modelo.
