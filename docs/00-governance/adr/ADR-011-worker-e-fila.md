# ADR-011 — Worker, fila e jobs agendados

> Status: **Aprovado em 21/12/2026** (Gabrielle). Evidência: spike local em `spikes/adr-011/` (resultados em `spikes/adr-011/results.json`). Depende da ADR-003 (opção A com salvaguardas, aprovada em 21/12/2026).

**Contexto.** Os comandos de domínio gravam um evento no `outbox` na mesma transação (ADR-003). Alguém precisa consumir esses eventos: notificações, recálculo de métricas e escopos de autorização, integrações e, mais tarde, importações e agentes de IA. Também há jobs de calendário: gerar períodos, abrir e fechar ciclos, lembrar de lançar indicadores. O CLAUDE.md diz que a chave secreta só existe no worker; esta ADR define onde o worker roda.

## Decisão proposta

1. **Fila: Supabase Queues (pgmq) no mesmo Postgres.** Sem serviço de fila externo.
2. **O `outbox` continua sendo o registro durável de eventos.** Um trigger `security definer` em `outbox` copia cada evento para as filas assinantes (`private.event_subscriptions`) com `pgmq.send`, **na mesma transação do comando**. Não existe processo que fica lendo o outbox: se o comando faz rollback, a mensagem some junto; se faz commit, ela existe.
3. **Uma fila por consumidor** (ex.: `notifications`, `metrics`, `authz_scope`), cada uma com sua fila de mortos `<fila>_dlq`.
4. **Consumidores em TypeScript, no mesmo código Next.js**, numa rota interna `POST /api/worker/drain`. Ela usa `withServiceTransaction` (salvaguarda 1 da ADR-003), lê lotes com `pgmq.read(fila, vt, qtd)` e para antes de um orçamento de tempo (proposta: 45 s, bem abaixo dos 300 s padrão das funções da Vercel).
5. **Processamento exatamente uma vez para efeitos no banco:** o registro em `private.processed_events (consumer, outbox_id)`, o efeito e o `pgmq.delete` acontecem na mesma transação. Efeitos externos (e-mail, webhooks) são pelo menos uma vez e mandam `outbox_id` como chave de idempotência ao provedor.
6. **Retentativas e fila de mortos:** a mensagem que falha volta sozinha quando o `vt` vence. Depois de 5 tentativas (`read_ct`), vai para `<fila>_dlq` e sai da fila principal. Fila de mortos com mensagem gera alerta.
7. **Disparo:** pg_cron a cada 5 segundos chama a rota com `net.http_post` (pg_net) e um segredo no cabeçalho. Como segurança extra, um Vercel Cron por minuto chama a mesma rota. Chamadas sobrepostas são seguras porque o `vt` impede duas leituras da mesma mensagem.
8. **Jobs só de SQL rodam direto no pg_cron**, sem HTTP: gerar `org_periods`, recalcular `authz_scope_*`, consolidações de métricas, limpeza de `cron.job_run_details` e de arquivos da fila.
9. **Consumidores não dependem de ordem.** Com vários consumidores, a ordem de entrega não é garantida. Use versão ou `updated_at` no payload quando a ordem importar.

## Evidência do spike (local, 21/12/2026)

Supabase CLI 3.7.0, Postgres 17.12, pgmq 1.5.1, pg_cron 1.6.4, pg_net 0.20.4, Supavisor em modo transação.

| Teste | Resultado |
| --- | --- |
| T1. Comando com rollback não deixa mensagem; com commit, gera uma por fila assinante | Passou (0 → 0 após rollback; 0 → 1 em cada fila após commit). Funcionou com o usuário `authenticated`, sem grant em `pgmq`, graças ao trigger `security definer` |
| T2. 2.000 eventos, 8 consumidores em paralelo | Passou: 2.000 efeitos, 0 duplicados, 0 falhas, cerca de 910 mensagens/s em loopback |
| T3. Worker morre depois de ler e antes de confirmar | Passou: a mensagem fica invisível durante o `vt` e volta depois; 1 efeito só |
| T4. Efeito gravado, mas confirmação perdida | Passou: a reentrega é reconhecida como duplicada e o efeito não se repete |
| T5. Mensagem venenosa | Passou: 5 falhas, depois vai para `notifications_dlq` com `attempts: 5`; fila principal vazia |
| T6. pg_cron a cada 5 s chamando a rota via pg_net com segredo | Passou: 6 chamadas em 31 s, intervalos de 5,00 a 5,01 s, todas autenticadas |

## Opções descartadas

- **Supabase Edge Functions como worker.** Limite de 2 s de CPU por execução e 400 s de duração no plano Pro (docs de limites). Principalmente, rodam em Deno, em outro código: a regra de negócio e o `core/db` teriam de ser duplicados. [Recomendação] Não usar para o worker; podem servir para webhooks de entrada simples, se surgir a necessidade.
- **Só Vercel Cron.** No plano Pro, o intervalo mínimo é 1 minuto; no Hobby, 1 vez por dia, sem precisão de horário (docs da Vercel). Atraso de até 1 minuto em notificações é aceitável, mas o pg_cron dá 5 s sem custo extra.
- **Worker em contêiner sempre ligado (Fly.io, Railway, Render).** Menor latência e sem limite de duração, mas é mais um serviço para operar, monitorar e pagar. **[Recomendação] Adiar.** Revisar quando surgir job que passe de 300 s (importação grande da E3, agentes da E8) ou fila com atraso constante acima de 1 minuto.
- **Fila externa (SQS, Redis, Inngest, Trigger.dev).** Exigiria um mecanismo próprio de outbox para manter a atomicidade com o banco. Não há volume que justifique (D-10 em aberto).

## Segurança

- A rota `/api/worker/drain` não é pública: exige o segredo `WORKER_CRON_SECRET`, comparado em tempo constante. [Recomendação] Guardar o segredo no Supabase Vault para o pg_cron ler, e nas variáveis de ambiente da Vercel para a rota.
- A rota é o único lugar com `withServiceTransaction`. Cada uso grava auditoria com o motivo (`consume:<consumidor>`, `dlq:<fila>`).
- O papel `authenticated` não recebe grant em `pgmq` nem em `pgmq_public`. O schema `pgmq_public` **não** é exposto na Data API. A documentação do Supabase oferece essa exposição para clientes, mas ela contraria a ADR-003.

## Observabilidade

- `pgmq.metrics(fila)` a cada minuto: tamanho da fila e idade da mensagem mais antiga. [Recomendação] Alerta se a mais antiga passar de 2 minutos ou se alguma `_dlq` tiver mensagem.
- `cron.job_run_details` cresce sem limite: job diário de limpeza.

## O que falta validar no ambiente hospedado [Pendente]

- Versões de pgmq, pg_cron e pg_net no projeto Supabase real.
- pg_net chegando à URL de produção da Vercel, com a proteção de deployment configurada para aceitar o segredo.
- Plano Pro da Vercel para o Vercel Cron de segurança (no Hobby ele roda 1 vez por dia).
- Latência real ponta a ponta (depende da região, D-10).

## Consequências

- `core/events` ganha `emit(tx, type, payload)` (insere no outbox) e `defineConsumer({ queue, handler })`. A assinatura de evento por fila é dado de migration, não código.
- Testes obrigatórios por consumidor: idempotência (mesma mensagem duas vezes gera um efeito), rollback não enfileira, mensagem venenosa vai para a fila de mortos.
- Sem infraestrutura nova até a E3. Quando um job passar de 300 s, ele é quebrado em etapas na fila ou vai para o worker em contêiner (nova ADR).

Fontes: [Supabase Queues — API](https://supabase.com/docs/guides/queues/api), [pgmq](https://supabase.com/docs/guides/queues/pgmq), [Supabase Cron](https://supabase.com/docs/guides/cron), [Edge Functions — limites](https://supabase.com/docs/guides/functions/limits), [Vercel Cron — preços e limites](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [Vercel — limites](https://vercel.com/docs/limits).
