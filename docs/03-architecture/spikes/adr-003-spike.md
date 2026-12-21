# Spike da ADR-003 — acesso a dados: opção A × opção B

> Status: Executado em 20/12/2026. Escolha: **Opção A com as quatro salvaguardas da seção 7 [Aprovado em 21/12/2026]**. Código: `spikes/adr-003/`. Dados brutos: `spikes/adr-003/results.json`.

## Resumo

- **As duas opções passaram nos quatro critérios da ADR-003.** Nenhum critério elimina uma delas.
- **[Recomendação] Opção A, com quatro salvaguardas obrigatórias** (seção 5). Ela mantém a regra de negócio em TypeScript, que é o que o Claude Code mantém e testa melhor. Os dois pontos fracos medidos têm correção conhecida.
- A opção B foi cerca de 2 vezes mais rápida e é mais segura por padrão. Se a prioridade for reduzir o risco de erro de programação acima da produtividade, B é a escolha.

## 1. Ambiente

- Supabase CLI 3.7.0 local: Postgres 17.12, GoTrue 2.199 (tokens ES256, verificados por JWKS), PostgREST 16.8, Supavisor 2.10.6 em **modo transação** (o mesmo tipo de pooler da porta 6543 do Supabase hospedado).
- Opção A: Drizzle ORM 0.45 sobre postgres.js 4.3 (`prepare: false`, exigido pelo modo transação), pool de 10 conexões, ligando no Supavisor. Por requisição: verificação do JWT, `begin`, `set_config('role','authenticated',true)` e `set_config('request.jwt.claims', …, true)` (equivalentes a `set local`), comando, `commit`.
- Opção B: supabase-js 2.120 chamando `rpc('update_priority_status')`, função `security invoker` em PL/pgSQL. Caminho: Kong → PostgREST → Postgres.
- Esquema mínimo no padrão das ADR-004 e ADR-005: `organizations`, `organization_members`, `priorities`, `priority_updates`, `audit.events`, `outbox`, RLS forçado, FKs compostas, helpers em `private` com `security definer` e `search_path = ''`.
- Comando típico (equivalente ao "mover negócio" da ADR-003): mudar o status de uma prioridade, gravar histórico, auditoria e evento no outbox, numa transação.
- **Limite:** tudo roda em loopback na mesma máquina. As latências medem o custo do caminho, não a rede de produção (seção 6).

## 2. Critério 1 — `auth.uid()` e políticas com `set local` no pooler

**Passou.** Dentro de `withUserTransaction`, `auth.uid()` devolveu o usuário certo, `current_user` foi `authenticated` e o RLS mostrou só 1 prioridade (a da própria organização).

## 3. Critério 3 — escrita entre organizações

**Passou nas duas opções.** Os 9 casos negativos falharam como esperado, os 2 positivos funcionaram, e o banco confirmou zero linhas forjadas.

| Caso | A | B |
| --- | --- | --- |
| Usuário da org A altera prioridade da org B (passando o id da org B) | not_found | not_found (P0002) |
| Usuário da org A altera prioridade da org B (passando o id da própria org) | not_found | not_found (P0002) |
| Membro altera prioridade de outra pessoa na mesma org (escopo `own`) | not_found | not_found (P0002) |
| Insert direto no outbox da org B | RLS 42501 | RLS 42501 (via REST) |
| Auditoria com outro usuário como autor | RLS 42501 | — (a função usa `auth.uid()`) |

O registro fora do escopo vira "não encontrado", o que já atende à regra do 404 em vez de 403 (ADR-005).

## 4. Critério 4 — vazamento de papel ou claims entre requisições

**Passou.** 2.000 requisições com 40 em paralelo sobre 10 conexões, alternando três usuários de duas organizações. Uma em cada quatro falhava depois de configurar o papel (rollback). Uma em cada quatro rodava fora de transação para checar se a conexão estava limpa. Resultado: **0 divergências e 0 erros**.

**Contraprova (achado importante).** Um único `set role authenticated` sem `local`, ou `set_config(…, false)`, contamina a conexão do servidor **dentro do Supavisor**. Depois disso, um cliente sem nenhuma relação com o primeiro rodou 200 consultas fora de transação e **40 delas executaram como o usuário do primeiro cliente**, com `auth.uid()` preenchido. As 200 consultas feitas por `withUserTransaction` no mesmo pool contaminado saíram corretas, porque o `set local` de cada transação sobrescreve o estado da sessão.

Consequência: na opção A, um erro de uma linha em qualquer lugar do código (inclusive num script ou job) pode fazer outra requisição agir como outro usuário. A opção B não tem esse risco, porque o código da aplicação não controla a sessão do banco.

## 5. Critério 2 — latência (p95 < 150 ms)

**Passou nas duas opções**, com folga, no cenário realista.

| Cenário (400 execuções, ms) | p50 | p95 | p99 | req/s |
| --- | --- | --- | --- | --- |
| A, sequencial | 12,5 | 18,5 | 22,8 | 77 |
| B, sequencial | 4,4 | 5,9 | 7,6 | 222 |
| A, 10 em paralelo, linhas diferentes | 20,6 | 30,9 | 54,6 | 461 |
| B, 10 em paralelo, linhas diferentes | 10,9 | 20,3 | 94,3 | 764 |
| A, 10 em paralelo, **mesma linha** | 26,3 | **331,8** | 862,9 | 138 |
| B, 10 em paralelo, mesma linha | 16,0 | 44,4 | 64,2 | 496 |
| A, comando em uma instrução só (CTE), sequencial | 4,9 | 7,4 | 8,7 | 194 |

Verificar o JWT por JWKS em cache custou 0,22 ms em média.

Leitura:

- A é mais lenta porque faz cerca de 8 idas ao banco por comando, contra 1 chamada HTTP em B. Quando o mesmo comando vira uma instrução só, A empata com B.
- **Linha disputada é o ponto fraco de A.** Ela segura o lock da linha durante várias idas ao banco, então 10 escritas na mesma linha passam de 150 ms no p95. No produto, isso acontece na reunião em andamento (vários participantes mexendo na mesma reunião) e em contadores agregados.

## 6. O que o spike não mediu

- **[Pendente]** Latência real com Vercel e Supabase hospedado. Depende da D-10 (região). Com função e banco na mesma região, cada ida ao banco custa cerca de 1 ms a mais, o que soma uns 8 ms em A e 1 a 2 ms em B. Precisa ser medido quando houver projeto hospedado.
- **[Hipótese]** Número de conexões com muitas funções serverless simultâneas na opção A. O Supavisor em modo transação existe para isso, mas não foi testado aqui.
- O worker e a fila (ADR-011) não foram testados neste spike.

## 7. Recomendação

**[Recomendação] Opção A**, com estas salvaguardas, que viram regra do `CLAUDE.md` se a Gabrielle aprovar:

1. **Toda consulta passa por `withUserTransaction` ou `withServiceTransaction`.** Os dois definem papel e claims com `set local` em toda transação; o de serviço define claims vazias explicitamente. Assim, mesmo uma conexão contaminada não afeta o resultado (comprovado na contraprova). O cliente Postgres cru não é exportado de `core/db`.
2. **Lint e teste no CI** que falham com `set role`, `set session`, `reset role` ou `set_config(…, false)` fora de `core/db`.
3. **Comandos com linha disputada** (reunião em andamento, contadores) são escritos como uma instrução só ou como função SQL chamada **pelo mesmo caminho da opção A** (`select fn(...)` dentro de `withUserTransaction`). Regra geral: travar a linha o mais tarde possível e fazer poucas idas ao banco depois do lock.
4. **Teste de saúde do pool** no CI e em produção: uma consulta fora de transação deve ver o papel de login e claims vazias; se não, alerta e recicla a conexão.

**Por que não B, se B foi mais rápida e mais segura por padrão:** a regra de negócio da E2 tem cerca de 60 regras (RN-EXE-001 a 062). Em B, elas iriam para PL/pgSQL, que é mais difícil de tipar, testar por unidade e revisar. As salvaguardas acima eliminam a diferença de segurança, e o caso de latência que importa é resolvido pela salvaguarda 3.

**Quando B seria melhor:** se a equipe (D-05) for mais forte em SQL do que em TypeScript, ou se a Gabrielle preferir não depender de lint e disciplina para a segurança da sessão.
