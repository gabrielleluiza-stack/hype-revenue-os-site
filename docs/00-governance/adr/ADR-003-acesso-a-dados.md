# ADR-003 — Caminho de acesso a dados e transações

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026 na direção. A escolha entre as opções A e B depende do spike de 3 dias.

**Contexto.** Comandos de negócio precisam gravar mudança, auditoria e evento na mesma transação. O RLS precisa continuar valendo mesmo quando a requisição vem do servidor.

**Decisão.**

1. O navegador nunca escreve direto no banco. Toda escrita passa por um comando de domínio no servidor (Server Action ou Route Handler), validado com Zod.
2. O navegador não lê tabelas de negócio direto. A exceção são assinaturas Realtime aprovadas caso a caso. O papel `anon` não recebe nenhum grant em tabelas de negócio.
3. O servidor acessa o Postgres por uma das duas opções abaixo. As duas executam como o papel `authenticated`, com as claims do usuário, então o RLS sempre se aplica:
   - **Opção A (recomendada):** conexão Postgres direta pelo pooler com um query builder tipado (Drizzle ou Kysely). Cada requisição abre uma transação, executa `set local role authenticated` e `set_config('request.jwt.claims', <claims verificadas>, true)`, roda o comando e faz commit. A lógica fica em TypeScript, fácil de testar e de o Claude Code manter.
   - **Opção B:** comandos atômicos como funções Postgres chamadas via RPC pelo cliente Supabase com o token do usuário. Mais seguro por padrão, mas a regra de negócio migra para PL/pgSQL.
4. As claims vindas do token são verificadas no servidor antes de serem aplicadas à sessão. Nunca se confia em claims enviadas pelo cliente.

**Critérios do spike (para escolher entre A e B).**

- `auth.uid()` e as políticas funcionam com `set local` dentro de transação no pooler em modo transação.
- Latência p95 abaixo de 150 ms num comando típico (mover negócio + histórico + auditoria + outbox).
- Teste negativo: um usuário da org A tentando escrever na org B recebe erro em ambas as opções.
- Nenhum vazamento de `role` ou de claims entre requisições que reutilizam a mesma conexão.

**Consequências.** Esta decisão exige uma camada `core/db` com `withUserTransaction(user, fn)` e `withServiceTransaction(reason, fn)`. Esta última só é permitida no worker, e cada uso é auditado.

**Resultado do spike (20/12/2026).** As opções A e B passaram nos quatro critérios. O spike achou um risco novo na opção A: um `set role` sem `local` contamina conexões do pooler e faz outras requisições agirem como outro usuário. A recomendação é a opção A com quatro salvaguardas. **Decisão (21/12/2026, Gabrielle): Opção A com as quatro salvaguardas [Aprovado].** Relatório: [`docs/03-architecture/spikes/adr-003-spike.md`](../../03-architecture/spikes/adr-003-spike.md).

**Salvaguardas obrigatórias da opção A [Aprovado em 21/12/2026].**

1. Toda consulta passa por `withUserTransaction` ou `withServiceTransaction`, que definem papel e claims com `set local` em toda transação (o de serviço define claims vazias). O cliente Postgres cru não é exportado de `core/db`.
2. Lint e teste no CI falham com `set role`, `set session`, `reset role` ou `set_config(…, false)` fora de `core/db`.
3. Comandos com linha disputada (reunião em andamento, contadores) são uma instrução só ou uma função SQL chamada dentro de `withUserTransaction`. Travar a linha o mais tarde possível.
4. Teste de saúde do pool no CI e em produção: consulta fora de transação deve ver o papel de login e claims vazias; caso contrário, alerta e recicla a conexão.
