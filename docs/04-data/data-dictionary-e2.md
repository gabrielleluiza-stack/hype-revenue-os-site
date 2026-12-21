# 3. E2 — dicionário de dados

> Status: Aprovado (19/12/2026) · Fonte: https://claude.ai/artifact/TfKpzDNECihGXUYiWpawrR

A E2 adiciona 24 tabelas. Todas seguem as convenções da Fundação: `organization_id` em tudo, FKs compostas (FKc), `created_at`, `updated_at` e RLS forçado. Essas colunas não são repetidas abaixo. “Sujeito” significa empresa, departamento, equipe ou pessoa, representado por três FKs tipadas (`department_id`, `team_id`, `person_id`) com `check (num_nonnulls(department_id, team_id, person_id) <= 1)`: todas nulas indicam a empresa.

### 3.1 Ciclos e períodos

| Tabela | Coluna | Tipo | Regras |
| --- | --- | --- | --- |
| `execution_cycles` | `name` | text not null | Ex.: “T1 2027”. Gerado, editável |
|  | `starts_on`, `ends_on` | date not null | Coincidem com um período `quarter`. Sem sobreposição por organização (constraint de exclusão com `daterange`, extensão `btree_gist`) |
|  | `status` | text not null default `'planned'` | `planned`, `active`, `closed`. No máximo um `active` por organização (índice único parcial) |
|  | `closed_at`, `closed_by` | timestamptz, uuid | Preenchidos ao encerrar |
| `org_periods` | `period_type` | text not null | `week`, `month`, `quarter`, `fiscal_year` |
|  | `starts_on`, `ends_on` | date not null | Semana começa em `organizations.week_starts_on`; trimestre e ano seguem `fiscal_year_start_month` |
|  | `label` | text not null | Ex.: “Sem 03/2027 (13–19 jan)” |
|  |  |  | Único `(organization_id, period_type, starts_on)`. O worker gera períodos até 24 meses à frente. Mudar a configuração da organização regenera só períodos futuros sem valores lançados |

### 3.2 Métricas, metas e painéis

**`metric_definitions`**

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `key` | text not null | Slug único por organização; imutável após o primeiro valor |
| `name` | text not null | 2 a 80 |
| `description` | text | Como medir, em palavras |
| `unit` | text not null | `count`, `currency`, `percent`, `duration_minutes`, `number` |
| `currency` | char(3) | Obrigatório se `unit = 'currency'` |
| `decimals` | smallint not null default 0 | 0 a 4; só exibição |
| `direction` | text not null | `higher_is_better`, `lower_is_better` |
| `periodicity` | text not null default `'week'` | `week`, `month`, `quarter` |
| `rollup` | text not null | Como agregar para períodos maiores: `sum`, `avg`, `last`, `max`, `min` |
| `source_type` | text not null default `'manual'` | `manual`, `formula`, `system` |
| `formula` | jsonb | Obrigatório se `formula`. Esquema: `{op: ratio\|sum\|difference\|product, operands: [metric_id...], multiplier}`. Operandos da mesma periodicidade, sem ciclos |
| `system_calculator`, `system_params` | text, jsonb | Reservados para a E3; o servidor rejeita `system` na E2 |
| `default_owner_user_id` | uuid | FKc membros |
| `version` | integer not null default 1 | Incrementa quando muda `unit`, `direction`, `rollup`, `formula` ou fonte. Cada versão é copiada para `metric_definition_versions (metric_id, version, snapshot jsonb, created_by)`, que é imutável |
| `archived_at` | timestamptz | Arquivada não recebe valores novos; histórico mantido |

**`metric_targets`**: `metric_id` (FKc), sujeito, `period_id` (FKc `org_periods`, do tipo da periodicidade ou maior), `target_value numeric(18,4) not null`, `tolerance_pct numeric(5,2) not null default 10` (faixa de atenção), `created_by`. Único por `(metric_id, sujeito, period_id)`.

**`metric_values`** (imutável, ADR-008)

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `metric_id` | uuid not null | FKc |
| sujeito | 3 FKs | Ver regra de sujeito |
| `period_id` | uuid not null | FKc; tipo igual à periodicidade da métrica |
| `value` | numeric(18,4) not null | Percentuais em pontos (37,5 = 37,5%) |
| `source` | text not null | `manual`, `formula`, `system` |
| `definition_version` | integer not null | Versão vigente da métrica no lançamento |
| `entered_by` | uuid | Nulo quando calculado |
| `note` | text | Até 500 |
| `supersedes_id` | uuid | FKc `metric_values`. Preenchido numa correção |
| `correction_reason` | text | Obrigatório se `supersedes_id` |
| `is_current` | boolean not null default true | Uma correção marca a anterior como `false` na mesma transação. Único parcial `(metric_id, sujeito, period_id) where is_current` |

`update` só é permitido na coluna `is_current`, e `delete` é proibido (trigger e grants).

**`scorecards`**: `name`, `team_id` (nulo = painel da empresa), `archived_at`. **`scorecard_items`**: `scorecard_id`, `metric_id`, sujeito, `owner_user_id not null` (quem responde pela linha na reunião), `position smallint`. Único `(scorecard_id, metric_id, sujeito)`. Limite de 25 itens por painel.

### 3.3 Objetivos e prioridades trimestrais

**`goals`**: `title` (3 a 160), `description`, `goal_type` (`result`, `activity`, `quality`, `strategic`), `parent_goal_id` (FKc, sem ciclos, profundidade máxima 5), `owner_user_id not null`, `department_id`, `team_id`, `metric_id` (FKc, opcional), `starts_on`, `ends_on`, `success_criteria` (obrigatório se `metric_id` nulo), `status` (`draft`, `active`, `achieved`, `not_achieved`, `canceled`), `status_reason`, `closed_at`, `closed_by`.

**`priorities`**

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `cycle_id` | uuid not null | FKc `execution_cycles`; ciclo `planned` ou `active` na criação |
| `title` | text not null | 3 a 120 |
| `description` | text |  |
| `success_criteria` | text not null | 10 a 1.000. O que precisa ser verdade no fim do ciclo |
| `owner_user_id` | uuid not null | FKc membros. Exatamente um responsável |
| `level` | text not null | `company`, `department`, `team`, `individual` |
| `department_id`, `team_id` | uuid | `department` exige `department_id`; `team` e `individual` exigem `team_id`; `company` exige ambos nulos |
| `goal_id` | uuid | FKc `goals`, opcional |
| `status` | text not null default `'on_track'` | `on_track`, `off_track`, `done`, `not_done`, `canceled` |
| `due_on` | date not null | Padrão: fim do ciclo; não pode passar dele |
| `last_update_at` | timestamptz | Atualizado por `priority_updates` |
| `closed_at`, `closed_by`, `close_note` |  | Obrigatórios em `done`, `not_done`, `canceled` |

**`priority_milestones`**: `priority_id`, `title` (3 a 120), `due_on` (dentro do ciclo), `done_at`, `done_by`, `position`. **`priority_updates`** (imutável): `priority_id`, `author_user_id`, `status` (status após a atualização), `note` (até 2.000), `created_at`.

### 3.4 Issues, reuniões e tarefas

**`issues`**

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `team_id` | uuid not null | FKc. Lista à qual a issue pertence |
| `horizon` | text not null default `'weekly'` | `weekly` (lista da reunião) ou `quarterly` (lista do planejamento trimestral) |
| `title` | text not null | 3 a 200 |
| `description` | text |  |
| `raised_by` | uuid not null | FKc membros |
| `owner_user_id` | uuid | Quem traz o contexto; opcional |
| `source` | text not null default `'manual'` | `manual`, `meeting`, `metric`, `priority`, `task` |
| `priority_id`, `metric_id`, `goal_id` | uuid | Vínculo opcional; no máximo um (`num_nonnulls <= 1`) |
| `rank` | smallint | 1 a 3 = top 3 da próxima discussão; único parcial por `(team_id, rank) where status = 'open'` |
| `status` | text not null default `'open'` | `open`, `resolved`, `dropped` |
| `resolution` | text | Obrigatório em `resolved` (10 a 2.000) |
| `resolved_at`, `resolved_by`, `resolved_in_meeting_id` |  |  |

**`meeting_series`**: `team_id not null`, `name`, `weekday` (1 a 7), `start_time time`, `duration_minutes` (30 a 180), `facilitator_user_id`, `note_taker_user_id`, `agenda_template jsonb not null` (lista de blocos `{type, label, minutes}`; `type` em `opening`, `indicators`, `priorities`, `announcements`, `tasks_review`, `issues`, `closing`; soma de `minutes` igual a `duration_minutes`), `archived_at`.

**`meetings`**

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `series_id` | uuid | FKc; nulo para reunião avulsa |
| `team_id` | uuid not null | Igual ao da série |
| `scheduled_for` | timestamptz not null |  |
| `status` | text not null default `'scheduled'` | `scheduled`, `in_progress`, `completed`, `canceled` |
| `facilitator_user_id` | uuid not null |  |
| `agenda` | jsonb not null | Cópia do modelo no início; editar a série não altera reuniões passadas |
| `current_block` | smallint | Índice do bloco em andamento (tempo real) |
| `started_at`, `ended_at` | timestamptz |  |
| `notes` | text | Ata livre |
| `average_rating` | numeric(3,1) | Calculada no encerramento |

**`meeting_attendees`**: PK `(meeting_id, user_id)`, `attendance` (`present`, `absent`, `excused`), `rating smallint` (1 a 10, opcional), `rating_comment`. **`meeting_announcements`**: `meeting_id`, `author_user_id`, `kind` (`customer`, `team`, `general`), `text` (até 500), `converted_issue_id`. **`meeting_issue_discussions`**: `meeting_id`, `issue_id`, `outcome` (`resolved`, `carried_over`, `dropped`), `discussed_at`. Único `(meeting_id, issue_id)`.

**`tasks`** (ADR-007): `title` (3 a 200), `description`, `assignee_user_id not null`, `created_by not null`, `team_id`, `due_on date not null`, `priority` (`low`, `normal`, `high`, `urgent`; padrão `normal`), `status` (`open`, `in_progress`, `blocked`, `done`, `canceled`), `completion_criteria`, `origin_type`, `origin_ref`, `meeting_id` (contexto: a reunião em que a tarefa nasceu ou é revista; fica fora da regra de vínculo único, D-18), vínculos `priority_id`, `issue_id`, `goal_id` (na E2; `deal_id`, `contact_id`, `company_id` na E3; `development_plan_id` na E5) com `check (num_nonnulls(priority_id, issue_id, goal_id) <= 1)` (cada vínculo novo entra nessa lista), `completed_at`, `completed_by`, `canceled_reason`. **`task_dependencies`**: PK `(task_id, depends_on_task_id)`, sem ciclos, mesma organização.

### 3.5 Plano Estratégico e notificações

**`strategic_plans`**: uma linha por organização (único `organization_id`), `draft jsonb not null` (rascunho atual), `published_version integer`, `published_at`, `published_by`. **`strategic_plan_versions`** (imutável): `plan_id`, `version`, `content jsonb`, `published_by`, `published_at`, `change_note`. O conteúdo segue um esquema Zod com seções de nomes próprios (glossário D-11): `values[]` (nome e descrição, até 7), `purpose`, `niche`, `long_term_goal` (texto e prazo), `three_year_outlook` (data, receita, lucro, medidas e lista de até 15 itens), `annual_plan` (data, receita, lucro, medidas e vínculos a `goals`), `target_market`, `differentiators[]` (até 5). Todas as seções são opcionais e a ordem e os rótulos são do produto, sem reproduzir o layout de materiais de terceiros.

**`notifications`**: `recipient_user_id`, `type` (ex.: `task.assigned`, `task.due_soon`, `metric.value_missing`, `priority.update_missing`, `meeting.starting`), `title`, `body`, `link_path`, `entity_type`, `entity_id`, `read_at`, `email_sent_at`. **`notification_preferences`**: PK `(organization_id, user_id, type)`, `in_app boolean`, `email boolean`. RLS: cada usuário só vê as próprias.
