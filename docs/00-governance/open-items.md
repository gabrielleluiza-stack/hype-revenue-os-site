# Pontos pendentes e próximos passos

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

As duas primeiras linhas abaixo destravam a E1; as demais podem ser resolvidas durante ela. Com elas, o próximo passo é o spike de ADR-003 e as primeiras migrations da Fundação.

| ID | Pendente | Quem decide | Bloqueia |
| --- | --- | --- | --- |
| — | Aprovar ADR-001 a ADR-008: concluído em 19/12/2026 | Gabrielle | Todas as migrations |
| D-11 | Resolvida em 19/12/2026: sem licença, EOS como base conceitual. Próximo passo: validação jurídica de PI antes do primeiro piloto pago | Gabrielle / sócios | Material comercial e primeiro piloto pago |
| D-05 | Tamanho e perfil da equipe de desenvolvimento | Gabrielle | Datas da E1 em diante |
| D-10 | Metas não funcionais: nº esperado de organizações e usuários no primeiro ano, disponibilidade, RPO/RTO | Gabrielle + engenharia | Plano do Supabase, particionamento |
| L-18 | Prazos de retenção (auditoria, eventos, dados de ex-colaboradores) | Jurídico | Políticas de retenção da E4 |
| MT-02 | [Hipótese] em uso: o catálogo de métricas é lido por quem tem `metrics.value.read` ou `metrics.definition.manage` (a matriz não tem permissão de leitura de definições) | Gabrielle | Visibilidade do catálogo |
| MT-03 | [Hipótese] em uso: `metric_definitions` ganhou `department_id` e `team_id`, que a matriz usa no escopo `department` de `metrics.definition.manage`, mas o dicionário da E2 não lista. Precisa entrar no dicionário antes das migrations | Gabrielle | Migration de `metric_definitions` |
| EX-01 | [Hipótese] em uso: o motivo do descarte de uma issue é gravado em `issues.resolution` (o dicionário não tem coluna própria) e o motivo da reabertura fica só no evento e na auditoria | Gabrielle | Migration de `issues` |
| EX-02 | [Hipótese] em uso: eventos `execution.issue.updated` e `execution.task.updated` para mudanças sem evento na spec (top 3, mover, status, dependências) | Gabrielle | Catálogo de eventos da E2 |
| EX-03 | [Recomendação] em uso: a spec pede arrastar para ordenar o top 3; o protótipo usa uma lista de seleção por issue, acessível pelo teclado. Arrastar pode vir depois, sem tirar a seleção | Gabrielle | Tela 6 |
| EX-05 | [Hipótese] em uso: o início de cada bloco (cronômetro da RN-EXE-042) fica em `started_at` dentro de `meetings.agenda`, sem coluna nova | Gabrielle | Migration de `meetings` |
| EX-06 | [Hipótese] em uso: participantes são quem tem usuário na equipe, mais facilitador e quem anota; todos começam presentes e quem conduz ajusta. Avisos podem ser registrados por quem participa | Gabrielle | Tela 5 |
| EX-07 | [Hipótese] em uso: no modo demonstração, a ata (RN-EXE-046) vira notificação no app; o e-mail é do worker (ADR-011). A próxima reunião (RN-EXE-048) nasce ao encerrar, ao cancelar e ao salvar a série; o caso “7 dias antes” e o encerramento automático (RN-EXE-047) são funções prontas para o worker. A atualização “em até 2 segundos” usa recarga periódica; em produção, Supabase Realtime | Gabrielle | Worker e Realtime |
| EX-08 | [Hipótese] em uso: no status derivado de objetivo (RN-EXE-027), o sujeito da métrica é a unidade do objetivo (empresa, departamento ou equipe) e o período final é o da periodicidade da métrica que contém `ends_on`. Antes do fim, vale o último valor lançado até o período final, comparado com a meta do período desse valor (ou, sem ela, com a meta do período final) | Gabrielle | Tela 8 e Command Center |
| EX-09 | [Hipótese] em uso: não se publica um Plano Estratégico com o rascunho vazio. O editor recebe listas uma por linha (valores como “Nome: descrição”), e publicar usa o último rascunho salvo. Os eventos `execution.goal.updated` e `execution.plan.draft_saved` não estão na spec | Gabrielle | Tela 9 |
| EX-10 | [Hipótese] em uso: o Command Center mostra o painel da empresa (ou o primeiro painel que a pessoa vê) na última semana fechada, os objetivos ativos da empresa, a próxima reunião e um resumo do plano publicado, além do que a seção 6 da spec lista | Gabrielle | Tela 12 |

**Próximos artefatos, na ordem (atualizado em 20/12/2026):**

1. Spike da ADR-003 executado em 20/12/2026 ([relatório](../03-architecture/spikes/adr-003-spike.md)). Opção A com salvaguardas escolhida em 21/12/2026. ADR-011 (worker e fila) aprovada em 21/12/2026.
2. `permission-matrix.yaml`: concluído, com Fundação e E2 (`docs/05-security/permission-matrix.yaml`).
3. Migrations da Fundação e suíte pgTAP de isolamento, geradas a partir de `docs/04-data/data-dictionary-foundation.md`. Liberado depois do item 1.
4. Especificação da E2: concluída e aprovada em 19/12/2026 (`docs/02-domains/execution/spec.md`).
