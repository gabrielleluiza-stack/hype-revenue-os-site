# ADR-007 — Entidade única de tarefas

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026.

**Decisão.**

1. Uma única tabela `tasks` para tarefas manuais, to-dos de reunião, ações de PDI, ações de CRM e tarefas criadas por automação ou agente. As tabelas `meeting_todos` e `development_actions` do PRD deixam de existir.
2. **Origem** (onde nasceu) e **vínculo** (do que trata) são separados:
   - `origin_type` em (`manual`, `meeting`, `priority`, `issue`, `development_plan`, `crm`, `automation`, `agent`) mais `origin_ref uuid` (rastreabilidade, sem FK);
   - vínculo por colunas FK tipadas e anuláveis: `meeting_id`, `priority_id`, `issue_id`, `goal_id`, `deal_id`, `contact_id`, `company_id`, `development_plan_id`, com `check (num_nonnulls(...) <= 1)`. Novo alvo exige migration, uma troca deliberada de flexibilidade por integridade.
3. Status: `open`, `in_progress`, `blocked`, `done`, `canceled`. Transições para `done` gravam `completed_at` e `completed_by`. Reabrir limpa os dois e fica no histórico.
4. Responsável é um membro (`assignee_user_id`, FK composta com `organization_members`). Tarefas de pessoas sem login não existem.
5. Dependências em `task_dependencies (task_id, depends_on_task_id)`, com bloqueio de ciclos e da mesma organização.
6. To-do de reunião recebe prazo padrão de 7 dias, configurável por organização. A reunião seguinte lista os to-dos da anterior pela coluna `meeting_id`.
7. Marcos de prioridade trimestral (`priority_milestones`) continuam separados. Eles são pontos de controle com data, não ações, e podem ter tarefas vinculadas.

**Consequências.** “Minhas tarefas” é uma única consulta. Indicadores como “to-dos concluídos na semana” e “tarefas vencidas” funcionam igual em todos os módulos. A tabela entra na E2.

**Emenda de 21/12/2026 (D-18).** `meeting_id` deixa de ser vínculo e passa a ser contexto: a reunião em que a tarefa nasceu ou é revista. Ele fica fora do `num_nonnulls`, que passa a ser `check (num_nonnulls(priority_id, issue_id, goal_id) <= 1)` na E2, com cada alvo novo (`deal_id`, `contact_id`, `company_id`, `development_plan_id`) entrando nessa lista. Assim, uma tarefa criada na reunião a partir de uma issue guarda `meeting_id` e `issue_id`, como pedem a RN-EXE-043 e a HU-EXE-10.
