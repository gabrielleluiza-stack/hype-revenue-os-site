# Especificação — E2 Execução

> Status: Aprovado (19/12/2026) · Fonte: https://claude.ai/artifact/TfKpzDNECihGXUYiWpawrR

## 2. E2 — problema, usuários e escopo

**Problema.** Empresas de software com time pequeno (D-03) definem metas e prioridades, mas perdem o acompanhamento entre o planejamento e a semana: os indicadores ficam em planilhas, os problemas se repetem sem dono e as decisões de reunião não viram tarefas rastreáveis.

**Resultado esperado.** Ao fim da E2, a empresa conduz toda a cadência de gestão no produto. O plano estratégico se desdobra em objetivos e prioridades trimestrais. O painel semanal de indicadores alimenta a reunião semanal. Issues são resolvidas em reunião e geram tarefas com responsável e prazo. Critério de saída (do plano de entregas): a Hype conduz 4 reuniões semanais seguidas só no produto.

**Usuários.**

| Usuário | O que faz na E2 |
| --- | --- |
| Fundador ou CEO (admin) | Escreve o plano estratégico, abre o trimestre, define prioridades da empresa |
| Gestor de área | Monta o painel da equipe, define metas, conduz a reunião semanal da equipe |
| Membro | Lança os próprios indicadores, atualiza suas prioridades, registra issues, conclui tarefas |
| Consultor da Hype | Facilita reuniões e o planejamento trimestral nos clientes de consultoria |

**Dentro do escopo.**

1. Ciclos trimestrais e períodos (semana, mês, trimestre, ano fiscal) gerados a partir da configuração da organização.
2. Métricas com fonte `manual` e `formula`. Fonte `system` só com a estrutura pronta e sem calculadoras: as calculadoras do CRM entram na E3.
3. Metas numéricas por métrica, sujeito e período.
4. Painéis semanais de indicadores por equipe ou empresa.
5. Objetivos (resultado, atividade, qualidade, estratégico) com hierarquia.
6. Prioridades trimestrais com responsável, critério de sucesso, marcos e atualizações.
7. Issues por equipe, com priorização e resolução.
8. Reunião semanal de gestão: série, pauta com blocos configuráveis, condução ao vivo, ata e nota da reunião.
9. Tarefas unificadas (ADR-007) com dependências.
10. Plano Estratégico em formato próprio, com versões.
11. Notificações no app e por e-mail para prazos, lançamentos pendentes e atribuições.

**Fora do escopo da E2.** Calculadoras de métricas do CRM (E3); objetivos de desenvolvimento, avaliações e 1:1 (E5); mapa de responsabilidades e processos (entrega própria após a E4, a priorizar); automações configuráveis (E7); qualquer recurso de IA (E8); dashboards personalizáveis; integração com calendário (E9).

> Dicionário de dados desta entrega: [docs/04-data/data-dictionary-e2.md](../../04-data/data-dictionary-e2.md). Permissões: [docs/05-security/permission-matrix.yaml](../../05-security/permission-matrix.yaml).

## 4. E2 — regras de negócio

Regras numeradas para rastreabilidade (RN-EXE-nnn). Toda regra tem ao menos um teste com o mesmo número no nome.

### Ciclos e períodos

- **RN-EXE-001** Uma organização tem no máximo um ciclo `active`. Ativar um ciclo exige que o anterior esteja `closed`.
- **RN-EXE-002** O próximo ciclo é criado automaticamente como `planned` 21 dias antes do fim do ciclo ativo, para permitir o planejamento.
- **RN-EXE-003** Encerrar um ciclo exige que todas as prioridades dele estejam em `done`, `not_done` ou `canceled`. A tela de encerramento lista as pendentes e permite fechá-las em lote.
- **RN-EXE-004** Datas de período são calculadas no fuso da organização. A semana de uma data é a que contém aquela data local.

### Métricas e metas

- **RN-EXE-010** Cada combinação (métrica, sujeito, período) tem no máximo um valor vigente. Lançar de novo vira correção: exige motivo e preserva o valor anterior.
- **RN-EXE-011** Valores manuais só podem ser lançados para o período corrente e os 4 anteriores. Lançar mais atrás exige `metrics.value.enter` com escopo `org` e motivo.
- **RN-EXE-012** Uma métrica `formula` é recalculada sempre que um operando muda no mesmo período. Divisão por zero gera valor ausente, nunca zero.
- **RN-EXE-013** Status de um valor diante da meta: `on_track` se atinge a meta; `at_risk` se fica dentro de `tolerance_pct` dela; `off_track` se fica além; `no_data` sem valor. A direção (`higher_is_better` ou `lower_is_better`) define o lado.
- **RN-EXE-014** Sem meta cadastrada, o valor aparece sem status. O sistema nunca inventa meta.
- **RN-EXE-015** Na terça-feira às 9h (horário da organização) **\[configurável\]**, o dono de cada linha de painel sem valor da semana anterior recebe uma notificação `metric.value_missing`.
- **RN-EXE-016** Mudar unidade, direção, agregação ou fórmula cria nova versão. Valores antigos mantêm a versão original e a interface sinaliza a quebra de série no gráfico.

### Objetivos e prioridades

- **RN-EXE-020** Toda prioridade tem exatamente um responsável, que precisa ser membro ativo da organização.
- **RN-EXE-021** Recomendação de foco: ao criar a 8ª prioridade de uma mesma pessoa num ciclo, ou a 8ª da empresa, a interface alerta, mas não bloqueia. O limite é configurável em `organizations.settings`.
- **RN-EXE-022** O responsável atualiza o status ao menos uma vez por semana. Sem atualização há 8 dias, ele recebe `priority.update_missing`, e o item aparece destacado na próxima reunião da equipe.
- **RN-EXE-023** Toda mudança de status gera um registro em `priority_updates`. A nota é obrigatória ao mudar para `off_track`.
- **RN-EXE-024** Mudar para `off_track` oferece criar uma issue vinculada na lista da equipe (não cria sozinho).
- **RN-EXE-025** Fechar como `done` ou `not_done` exige `close_note`. Uma prioridade fechada só é reaberta com `execution.priority.close` e motivo, enquanto o ciclo não estiver `closed`.
- **RN-EXE-026** Ao encerrar o ciclo, prioridades `not_done` podem ser copiadas para o ciclo seguinte. A cópia guarda `copied_from_id` (coluna uuid FKc em priorities), e a original continua `not_done`.
- **RN-EXE-027** Um objetivo com métrica tem status derivado da meta do período final (RN-EXE-013) até ser fechado manualmente. Um objetivo sem métrica só é fechado por decisão humana com `status_reason`.

### Issues

- **RN-EXE-030** Uma issue pertence a uma equipe. Movê-la para outra equipe exige `execution.issue.resolve` nas duas.
- **RN-EXE-031** Por equipe, no máximo 3 issues abertas têm `rank` (1, 2, 3). Dar rank a uma quarta exige remover de outra.
- **RN-EXE-032** Resolver exige `resolution`. Se a resolução gerar ações, elas são tarefas com `issue_id` e `origin_type = 'meeting'` (quando em reunião) ou `'issue'`.
- **RN-EXE-033** Issues `weekly` abertas há mais de 30 dias aparecem sinalizadas no início do planejamento trimestral, com a opção de mover para `quarterly`.
- **RN-EXE-034** Resolvida ou descartada, a issue fica só leitura, exceto para reabertura com motivo.

### Reunião semanal de gestão

- **RN-EXE-040** Pode iniciar e conduzir uma reunião quem tem `execution.meeting.manage` no escopo da equipe ou é o facilitador designado.
- **RN-EXE-041** Ao iniciar, a pauta é copiada da série, e cada bloco puxa dados vivos: o bloco de indicadores mostra o painel da equipe da semana anterior; o de prioridades, as prioridades da equipe e dos membros; o de tarefas, as tarefas criadas na reunião anterior; o de issues, as issues abertas `weekly` da equipe por rank.
- **RN-EXE-042** Os tempos dos blocos são indicativos. A interface mostra o tempo decorrido e alerta ao estourar, mas não encerra o bloco.
- **RN-EXE-043** Durante a reunião, criar tarefa a partir de uma issue define `meeting_id`, `issue_id`, `origin_type = 'meeting'` e prazo padrão de 7 dias (configurável).
- **RN-EXE-044** Issues discutidas e não resolvidas recebem `outcome = 'carried_over'` e continuam abertas.
- **RN-EXE-045** Ao encerrar, cada participante presente pode dar uma nota de 1 a 10. A média ignora quem não votou. Nota abaixo de 8 pede um comentário opcional.
- **RN-EXE-046** Ao encerrar, a ata (resumo automático do que mudou: issues resolvidas, tarefas criadas, status de prioridades alterados, avisos) é enviada por e-mail aos participantes.
- **RN-EXE-047** Uma reunião `in_progress` há mais de 4 horas é encerrada pelo worker como `completed`, com aviso ao facilitador.
- **RN-EXE-048** A série gera a próxima reunião `scheduled` ao encerrar a atual ou 7 dias antes da data, o que vier primeiro.

### Tarefas

- **RN-EXE-050** O responsável precisa estar no escopo de criação de quem cria (ex.: membro com escopo `team` só atribui a colegas de equipe).
- **RN-EXE-051** Uma tarefa com dependência aberta não pode ir para `done`. A interface mostra quais bloqueiam.
- **RN-EXE-052** `due_on` no passado na criação é rejeitado. Tarefa vencida continua com o status atual e ganha o indicador “vencida” (calculado, não gravado).
- **RN-EXE-053** Notificações: `task.assigned` na atribuição (exceto para si mesmo) e `task.due_soon` 1 dia antes do prazo, às 9h locais.

### Plano Estratégico

- **RN-EXE-060** Existe um rascunho e no máximo uma versão publicada vigente. Publicar cria uma nova versão imutável com nota de mudança.
- **RN-EXE-061** Todos os membros leem a versão publicada. O rascunho só é visto por quem tem `execution.plan.manage`.
- **RN-EXE-062** O produto não oferece textos-modelo copiados de metodologias de terceiros. Os exemplos de preenchimento são escritos pela Hype (D-11).

## 5. E2 — máquinas de estado

Qualquer transição fora destas tabelas é rejeitada pelo serviço de domínio com erro `invalid_transition`. As transições também são validadas por trigger no banco.

### Prioridade trimestral

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `on_track` | `off_track` | `execution.priority.update` | Nota obrigatória (RN-EXE-023) |
| `off_track` | `on_track` | `execution.priority.update` |  |
| `on_track` ou `off_track` | `done` ou `not_done` | `execution.priority.close` | `close_note` obrigatória |
| `on_track` ou `off_track` | `canceled` | `execution.priority.close` | Motivo obrigatório |
| `done`, `not_done` ou `canceled` | `on_track` | `execution.priority.close` | Ciclo não `closed`; motivo |

### Ciclo

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `planned` | `active` | `execution.cycle.manage` ou worker na data de início | Nenhum outro `active` |
| `active` | `closed` | `execution.cycle.manage` | RN-EXE-003 |

### Issue

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `open` | `resolved` | `execution.issue.resolve` | `resolution` obrigatória; limpa `rank` |
| `open` | `dropped` | `execution.issue.resolve` | Motivo; limpa `rank` |
| `resolved` ou `dropped` | `open` | `execution.issue.resolve` | Motivo |

### Reunião

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `scheduled` | `in_progress` | RN-EXE-040 | No máximo uma reunião `in_progress` por equipe |
| `in_progress` | `completed` | RN-EXE-040 ou worker (RN-EXE-047) | Dispara RN-EXE-046 e RN-EXE-048 |
| `scheduled` | `canceled` | `execution.meeting.manage` ou facilitador | Motivo opcional |

### Tarefa

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `open` | `in_progress`, `blocked` | Responsável ou `execution.task.update` |  |
| `in_progress` | `open`, `blocked` | Idem |  |
| `blocked` | `open`, `in_progress` | Idem |  |
| `open`, `in_progress` | `done` | Idem | Sem dependências abertas (RN-EXE-051); grava `completed_at` e `completed_by` |
| qualquer aberto | `canceled` | Criador ou `execution.task.update` | `canceled_reason` obrigatório |
| `done`, `canceled` | `open` | Idem | Limpa `completed_*`; registrado na auditoria |

### Objetivo

| De | Para | Quem | Condição |
| --- | --- | --- | --- |
| `draft` | `active` | `execution.goal.manage` | Tem métrica ou `success_criteria` |
| `active` | `achieved`, `not_achieved`, `canceled` | `execution.goal.manage` | `status_reason` obrigatório |
| `achieved`, `not_achieved`, `canceled` | `active` | `execution.goal.manage` | Motivo |

## 6. E2 — eventos e impacto em outros módulos

Todos os eventos passam pelo outbox (ADR-003), com carga validada por Zod e sem dados sensíveis. Na E2, os consumidores são internos: notificações, recálculo de fórmulas e o Command Center. A partir da E3, outros domínios passam a consumir esses eventos.

| Evento | Quando | Consumidores na E2 | Consumidores futuros |
| --- | --- | --- | --- |
| `execution.cycle.activated` / `.closed` | Transições de ciclo | Notificações; geração do próximo ciclo | Automações (E7), agentes (E8) |
| `metrics.value.recorded` | Valor novo ou correção | Recálculo de fórmulas; status de objetivos | Sales Performance (E5), Health Score (E6) |
| `metrics.value.missing` | RN-EXE-015 | Notificações | Automações |
| `execution.priority.created` / `.status_changed` / `.closed` | Criação e transições | Notificações; destaque na reunião | Agentes (alerta de risco) |
| `execution.priority.update_missing` | RN-EXE-022 | Notificações | Automações |
| `execution.issue.created` / `.resolved` / `.dropped` | Criação e transições | Contadores do Command Center | Automações, agentes |
| `execution.meeting.started` / `.completed` | Transições | Tempo real; e-mail de ata; próxima reunião | Agentes (preparação de pauta, E8) |
| `execution.task.assigned` / `.completed` / `.due_soon` / `.overdue` | Atribuição, transição, agenda | Notificações | Métricas de execução; automações |
| `execution.plan.published` | RN-EXE-060 | Notificação a todos os membros | — |
| `execution.goal.status_changed` | Transições e status derivado | Command Center | Agentes |

**Impacto em outros módulos.**

- **CRM (E3):** as calculadoras `system` de métricas leem negócios e atividades. A E2 deixa a interface de calculadora pronta. Tarefas ganham os vínculos `deal_id`, `contact_id` e `company_id`.
- **Performance (E5):** painéis por pessoa e objetivos de desenvolvimento reutilizam `metric_*` e `goals` com o sujeito `person_id`. Não é preciso criar tabela nova de metas.
- **Carteiras (E6):** MRR e churn deixam de ser manuais e viram calculadoras sobre contratos.
- **Command Center:** na E2, uma tela fixa com prioridades da empresa por status, painel da empresa, issues abertas por equipe e tarefas vencidas por pessoa.

## 7. E2 — telas e estados

Toda tela tem quatro estados obrigatórios: carregando (esqueleto), vazio (explicação e ação principal), erro (mensagem e tentar de novo) e sem permissão (404 para registro, mensagem para módulo). Protótipos de baixa fidelidade das telas 1, 3, 5 e 6 devem ser aprovados antes da implementação.

| # | Tela | Conteúdo e ações principais | Estado vazio |
| --- | --- | --- | --- |
| 1 | Execução: visão do ciclo | Prioridades do ciclo ativo agrupadas por nível (empresa, departamento, equipe, individual), status, responsável, dias sem atualização; filtros por equipe e responsável; criar prioridade | “Nenhuma prioridade neste trimestre” + criar prioridade + abrir planejamento |
| 2 | Prioridade: detalhe | Critério de sucesso, marcos, linha do tempo de atualizações, tarefas e issues vinculadas, objetivo pai; atualizar status com nota | — |
| 3 | Painel semanal de indicadores | Grade métrica × últimas 13 semanas, célula colorida por status (cor + ícone, nunca só cor), meta, dono; lançar valor na célula; correção com motivo; histórico por célula | “Monte o painel da equipe” + escolher métricas |
| 4 | Métricas: catálogo | Lista de definições, criar e editar, fórmulas, versões, metas por período | Modelos sugeridos para empresas de software (D-03) |
| 5 | Reunião semanal: condução | Barra de blocos com cronômetro; cada bloco com dados vivos (RN-EXE-041); painel lateral para criar tarefa e issue; presença; nota final; atualização em tempo real para todos os participantes | — |
| 6 | Issues da equipe | Listas `weekly` e `quarterly`; arrastar para ordenar e marcar top 3; resolver com resolução e tarefas | “Nenhuma issue aberta” + registrar issue |
| 7 | Minhas tarefas | Tarefas do usuário por prazo (vencidas, hoje, semana, depois), filtros por origem; concluir em um clique | “Tudo em dia” |
| 8 | Objetivos | Árvore de objetivos com status derivado e vínculos a métricas e prioridades | Criar primeiro objetivo |
| 9 | Plano Estratégico | Leitura da versão publicada; editor do rascunho por seção; publicar com nota; histórico de versões com comparação | Assistente de preenchimento com exemplos escritos pela Hype |
| 10 | Reuniões: séries e histórico | Configurar série (dia, hora, blocos, facilitador); lista de reuniões passadas com ata e nota média | Criar série com modelo padrão |
| 11 | Planejamento trimestral | Encerrar ciclo (RN-EXE-003), revisar issues `quarterly` e antigas (RN-EXE-033), criar prioridades do próximo ciclo, copiar não concluídas | — |
| 12 | Command Center (fixo) | Ver seção 6 | Orientação de configuração inicial |

**Modelo de pauta padrão** **\[Recomendação, definido pela Hype\]**: abertura (5 min), indicadores (10), prioridades (10), avisos (5), revisão de tarefas (5), issues (50), encerramento (5), total de 90 minutos. Os nomes, a ordem e os tempos podem ser editados por série. O modelo é da Hype e não reproduz a agenda de terceiros (D-11).

## 8. E2 — histórias e critérios de aceite

São 14 histórias, em ordem de implementação. Cada uma tem cenários positivos e ao menos um negativo de permissão ou de regra.

### HU-EXE-01 Configurar o calendário de gestão

Como admin, quero definir início da semana e do ano fiscal, para que semanas e trimestres batam com a rotina da empresa.

- Dado uma organização com semana iniciando na segunda, quando o admin muda para domingo e salva, então os períodos futuros sem valores são regenerados e os períodos com valores não mudam.
- Dado um gestor, quando tenta alterar o calendário, então a ação é negada e registrada na auditoria.

### HU-EXE-02 Abrir e encerrar o trimestre

Como admin, quero ativar o ciclo e encerrá-lo com as prioridades fechadas, para começar o próximo trimestre limpo.

- Dado um ciclo `active` com 2 prioridades `on_track`, quando o admin tenta encerrar, então o sistema bloqueia e lista as 2 (RN-EXE-003).
- Dado todas fechadas, quando encerra e escolhe copiar as `not_done`, então cópias são criadas no ciclo seguinte com `copied_from_id`.
- Dado um ciclo `active`, quando alguém tenta ativar outro, então recebe erro.

### HU-EXE-03 Criar métricas e metas

Como gestor, quero cadastrar métricas manuais e de fórmula com metas semanais, para acompanhar a equipe.

- Dado a métrica “Taxa de conversão” = `ratio(ganhos, oportunidades) × 100`, quando oportunidades da semana = 0, então o valor fica ausente e o status é `no_data`.
- Dado uma fórmula que referencia a si mesma direta ou indiretamente, quando salva, então recebe `formula_cycle`.
- Dado uma métrica com `source_type = 'system'`, quando salva na E2, então recebe `not_available_yet`.

### HU-EXE-04 Montar o painel semanal da equipe

Como gestor, quero escolher as métricas do painel e o dono de cada linha, para que cada pessoa saiba o que reportar.

- Dado um painel com 25 itens, quando tenta adicionar o 26º, então recebe erro de limite.
- Dado um dono de linha que não está no escopo do gestor, quando salva, então recebe erro.

### HU-EXE-05 Lançar e corrigir indicadores

Como membro, quero lançar meus valores da semana e corrigir um erro, sem perder o histórico.

- Dado um valor vigente de 12, quando lanço 15 com motivo, então 15 fica vigente, 12 fica com `is_current = false` e o histórico mostra as duas linhas.
- Dado que não informo motivo numa correção, então recebo erro de validação.
- Dado o período de 6 semanas atrás, quando um membro tenta lançar, então é negado (RN-EXE-011).
- Dado uma métrica de outro membro, quando tento lançar com escopo `own`, então é negado.

### HU-EXE-06 Criar prioridades do trimestre

Como gestor, quero criar prioridades com responsável, critério de sucesso e marcos.

- Dado nível `team` sem `team_id`, quando salva, então recebe erro.
- Dado `due_on` depois do fim do ciclo, então recebe erro.
- Dado que o responsável já tem 7 prioridades no ciclo, quando crio a 8ª, então vejo o alerta e consigo salvar (RN-EXE-021).

### HU-EXE-07 Atualizar minha prioridade

Como responsável, quero atualizar o status semanalmente com uma nota.

- Dado `on_track`, quando mudo para `off_track` sem nota, então recebo erro.
- Dado `off_track` com nota, então um `priority_updates` é criado e recebo a oferta de criar issue (RN-EXE-024).
- Dado 8 dias sem atualização, então recebo `priority.update_missing`.
- Dado a prioridade de outra pessoa, quando um membro tenta atualizar, então é negado.

### HU-EXE-08 Registrar e priorizar issues

Como membro, quero registrar issues na lista da minha equipe e marcar as 3 mais importantes.

- Dado 3 issues com rank, quando tento dar rank a uma 4ª, então recebo erro e a interface pede para liberar uma posição.
- Dado uma equipe da qual não faço parte, quando abro uma issue dela pela URL, então recebo 404.

### HU-EXE-09 Configurar a série de reuniões

Como gestor, quero definir dia, hora, facilitador e blocos da reunião semanal.

- Dado blocos que somam 85 minutos numa reunião de 90, quando salva, então recebe erro.
- Dado uma série salva, então a próxima reunião aparece como `scheduled`.

### HU-EXE-10 Conduzir a reunião semanal

Como facilitador, quero conduzir a reunião com os dados da equipe na tela e registrar decisões.

- Dado uma reunião `scheduled`, quando inicio, então a pauta é copiada e todos os participantes conectados veem o bloco atual em até 2 segundos.
- Dado o bloco de issues, quando resolvo uma issue com resolução e crio 2 tarefas, então as tarefas têm `meeting_id`, `issue_id`, prazo +7 dias, e a issue fica `resolved` com `resolved_in_meeting_id`.
- Dado outra reunião da mesma equipe `in_progress`, quando tento iniciar, então recebo erro.
- Dado um membro sem `execution.meeting.manage` que não é o facilitador, quando tenta iniciar, então é negado.

### HU-EXE-11 Encerrar a reunião

Como facilitador, quero encerrar com notas dos participantes e ata enviada a todos.

- Dado 5 presentes e 4 notas (8, 9, 7, 10), quando encerro, então `average_rating` = 8,5.
- Dado o encerramento, então cada participante recebe a ata por e-mail em até 5 minutos e a próxima reunião é criada.

### HU-EXE-12 Gerenciar minhas tarefas

Como membro, quero ver minhas tarefas por prazo e concluí-las rapidamente.

- Dado uma tarefa com dependência aberta, quando tento concluir, então recebo erro com a tarefa bloqueante.
- Dado um membro, quando cria tarefa para alguém fora das suas equipes, então é negado (RN-EXE-050).
- Dado uma tarefa concluída, quando reabro, então `completed_at` é limpo e a auditoria registra a reabertura.

### HU-EXE-13 Desdobrar objetivos

Como admin, quero criar objetivos da empresa e desdobrá-los em objetivos de área ligados a métricas e prioridades.

- Dado um objetivo pai e filho, quando tento tornar o pai filho do próprio filho, então recebo `goal_cycle`.
- Dado um objetivo com métrica e meta atingida no período final, então o status derivado é `on_track` até o fechamento manual.

### HU-EXE-14 Publicar o Plano Estratégico

Como admin, quero editar o plano em rascunho e publicar versões para a empresa.

- Dado um rascunho alterado, quando publico com nota, então a versão N+1 é criada, todos os membros são notificados e a versão N continua consultável no histórico.
- Dado um membro, quando tenta abrir o rascunho, então é negado e vê apenas a versão publicada.

## 9. E2 — testes obrigatórios, riscos e pendências

### Testes obrigatórios

| Tipo | Cobertura mínima |
| --- | --- |
| pgTAP: isolamento | As 24 tabelas, com dois tenants e quatro operações negativas cada (ADR-004) |
| pgTAP: permissões | Gerado da matriz: um positivo e um negativo por célula preenchida, um negativo por célula vazia |
| pgTAP: integridade | Imutabilidade de `metric_values`, `priority_updates` e `strategic_plan_versions`; únicos parciais (valor vigente, rank, ciclo ativo, reunião em andamento); ciclos em objetivos, fórmulas, departamentos e dependências |
| Unitário (Vitest) | Toda RN-EXE com ao menos um teste com o número da regra no nome; cálculo de períodos com fusos e início de semana diferentes; status diante da meta nas duas direções e na faixa de tolerância |
| Integração | Comandos com transação completa (registro + auditoria + outbox); idempotência dos consumidores de eventos; notificações agendadas |
| Ponta a ponta (Playwright) | HU-EXE-02, 05, 07, 10, 11 e 12 completas; reunião com dois navegadores para o tempo real |
| Acessibilidade | Telas 3, 5 e 7 navegadas só com teclado; status nunca comunicado só por cor |

### Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Escopo da E2 grande para 5 a 7 semanas (24 tabelas, 12 telas) | Atraso no MVP | Ordem das histórias já prioriza o critério de saída; Objetivos (HU-13) e Plano Estratégico (HU-14) podem deslizar para a E3 sem quebrar a reunião semanal |
| Tempo real da reunião com RLS | Latência ou dados vazando entre equipes | Validar Supabase Realtime com políticas no spike do ADR-003; alternativa é atualização periódica a cada 3 segundos |
| Fórmulas encadeadas | Recálculo em cascata lento ou inconsistente | Limite de profundidade 3; recálculo no worker em ordem topológica |
| Proximidade com o método de referência (D-11) | Risco de PI | Glossário obrigatório; revisão jurídica das telas 1, 3, 5, 9 e 11 antes do piloto pago |
| Adoção: lançamento manual de indicadores é trabalhoso | Painéis vazios | Lembretes (RN-EXE-015) e, na E3, métricas automáticas do CRM |

### Pendências para você

1. Validar os nomes da interface do glossário, especialmente “Painel Semanal de Indicadores”, “Prioridades Trimestrais” e “Reunião Semanal de Gestão”.
2. Confirmar o modelo de pauta padrão de 90 minutos ou ajustar os blocos.
3. Confirmar os limites sugeridos: 7 prioridades por pessoa antes do alerta, 25 linhas por painel, 4 semanas para lançamento retroativo, 8 dias sem atualização.
4. Indicar quais 5 a 10 métricas a Hype quer no catálogo de modelos para empresas de software.

**Próximo passo sugerido:** com as respostas acima, a especificação da E3 (CRM essencial) no mesmo formato, ou o pacote da Fundação pronto para o Claude Code (`CLAUDE.md`, estrutura `docs/` e os documentos aprovados convertidos em Markdown).
