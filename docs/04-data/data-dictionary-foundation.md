# Dicionário de dados — Fundação (E1)

> Status: Aprovado com os ADRs 001–008 · Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

## Dicionário de dados da Fundação — convenções

A Fundação (E1) tem 20 tabelas em quatro grupos. As tabelas de métricas, tarefas e CRM descritas nos ADRs 007 e 008 entram no dicionário da E2 e da E3. As convenções abaixo valem para todas as tabelas, inclusive as futuras.

| Convenção | Regra |
| --- | --- |
| Nomes | `snake_case`, tabelas no plural, em inglês. Os rótulos em português ficam na interface e na camada de terminologia |
| Chave primária | `id uuid default gen_random_uuid()`. Exceções: tabelas de ligação (chave composta), `permissions` (chave textual), `audit.audit_log` (`bigint identity`) |
| Tenant | `organization_id uuid not null` + `unique (organization_id, id)` + FKs compostas (ADR-004) |
| Colunas padrão | `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()` (trigger `private.touch_updated_at`), `created_by uuid` quando a autoria importa |
| Arquivamento | `archived_at timestamptz` em entidades de negócio. Listagens padrão filtram `archived_at is null`. Exclusão física só por fluxo LGPD |
| Estados | `text` + `check (... in (...))`. Sem `enum` do Postgres |
| Texto | `text` com `check (char_length(...) between x and y)` quando houver limite de negócio. E-mails em `citext` (extensão `citext`) |
| Datas | `timestamptz` para instantes. `date` para datas de calendário (prazo, início de vínculo). Fuso da organização para cálculos de período |
| Dinheiro | `numeric(18,2)` + `currency char(3) not null default 'BRL'` |
| JSONB | Apenas configurações, campos personalizados validados e cargas de eventos. Nunca para dados que entram em relatórios |
| Índices | Toda FK indexada. Toda consulta de listagem tem índice começando por `organization_id` |
| RLS | Habilitado e forçado em todas as tabelas de `public`. Políticas separadas por operação. Funções auxiliares em `private` |
| Sensibilidade | Cada coluna com dado pessoal é marcada no dicionário: **P** (pessoal), **S** (pessoal sensível ou de avaliação). A auditoria mascara colunas **S** |

Nas tabelas a seguir, “FKc” significa FK composta com `organization_id`. A coluna “RLS” resume a regra; as políticas completas vêm da matriz de permissões.

## Grupo A — Organizações e identidade

### `organizations`

Uma empresa cliente (tenant). A Hype Operations é uma linha comum com `is_platform_owner = true`.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | uuid | PK |
| `name` | text not null | 2 a 120 caracteres |
| `slug` | citext not null | Único global; `^[a-z0-9](?:[a-z0-9-]{1,46})[a-z0-9]$`; reservados (`app`, `admin`, `api`, `www`) bloqueados |
| `status` | text not null default `'trial'` | `trial`, `active`, `suspended`, `archived`. Em `suspended` a leitura continua permitida e as escritas são bloqueadas pelo servidor |
| `timezone` | text not null default `'America/Sao_Paulo'` | Nome IANA validado no servidor |
| `locale` | text not null default `'pt-BR'` | `pt-BR` no MVP |
| `default_currency` | char(3) not null default `'BRL'` | ISO 4217 |
| `week_starts_on` | smallint not null default 1 | 1 = segunda a 7 = domingo. Base das métricas semanais |
| `fiscal_year_start_month` | smallint not null default 1 | 1 a 12. Base dos trimestres |
| `terminology_profile` | `—` | `Removida pela D-11. Não criar esta coluna; rótulos vêm do arquivo de textos da aplicação` |
| `is_platform_owner` | boolean not null default false | Índice único parcial `where is_platform_owner`: só uma organização no sistema |
| `settings` | jsonb not null default `'{}'` | Configurações não relacionais, validadas por esquema Zod versionado |
| `created_at`, `updated_at`, `archived_at` | timestamptz | Padrão |

**RLS:** select para membros ativos; update de `name`, `timezone`, `week_starts_on`, `fiscal_year_start_month`, `settings` com `admin.organization.update`. Insert e as colunas `status`, `is_platform_owner` e `terminology_profile` só pelo servidor (criação de conta) ou pelo worker.

### `profiles`

Identidade global de login (ADR-006). Uma linha por usuário de `auth.users`.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | uuid | PK; FK `auth.users(id)` on delete cascade |
| `full_name` | text not null | 2 a 120. **P** |
| `email` | citext not null | Copiado de `auth.users` por trigger; nunca editado direto. **P** |
| `avatar_path` | text | Caminho no Storage, não URL pública |
| `locale` | text not null default `'pt-BR'` | Preferência do usuário |
| `created_at`, `updated_at` | timestamptz | Padrão |

**RLS:** o próprio usuário lê e altera `full_name`, `avatar_path` e `locale`. Outros usuários só leem perfis de quem compartilha ao menos uma organização ativa com eles. **Exclusão:** o fluxo LGPD remove `auth.users`, e o cascade remove o perfil. As referências históricas em outras tabelas usam `on delete set null` ou passam por anonimização.

### `organization_members`

Vínculo de acesso de um usuário com uma organização.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `organization_id` | uuid not null | PK parte 1; FK `organizations` |
| `user_id` | uuid not null | PK parte 2; FK `profiles` |
| `member_type` | text not null default `'internal'` | `internal` ou `external_consultant` |
| `status` | text not null default `'active'` | `active`, `suspended` ou `removed`. Convites pendentes ficam em `invitations`, não aqui |
| `expires_at` | timestamptz | `check (member_type = 'internal' or expires_at is not null)`. Após a data, o worker muda o status para `suspended` |
| `invited_by` | uuid | Usuário que convidou |
| `joined_at` | timestamptz not null default now() |  |
| `removed_at` | timestamptz | Preenchido quando `status = 'removed'` |
| `created_at`, `updated_at` | timestamptz | Padrão |

**Índices:** `(user_id)` para listar as organizações do usuário. **RLS:** membros ativos veem os outros membros da mesma organização. Alterações exigem `admin.members.manage`. **Regra:** sempre deve existir ao menos um membro ativo com papel `org_admin`. Um trigger impede remover ou rebaixar o último admin.

### `invitations`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | uuid | PK |
| `organization_id` | uuid not null | FK |
| `email` | citext not null | **P** |
| `member_type` | text not null default `'internal'` | Igual a `organization_members` |
| `role_ids` | uuid\[\] not null | Papéis concedidos ao aceitar; validados no servidor contra a organização |
| `person_id` | uuid | FKc `org_people`. Vincula o convite a uma pessoa já cadastrada (opcional) |
| `member_expires_at` | timestamptz | Obrigatório se `external_consultant` |
| `token_hash` | text not null | SHA-256 do token. O token em claro só existe no e-mail |
| `expires_at` | timestamptz not null default now() + 7 dias |  |
| `invited_by` | uuid not null | FKc `organization_members` |
| `accepted_at`, `revoked_at` | timestamptz | No máximo um preenchido |
| `created_at` | timestamptz | Padrão |

**Índices:** único parcial `(organization_id, email) where accepted_at is null and revoked_at is null`. **RLS:** leitura e escrita com `admin.members.manage`. A aceitação ocorre no servidor, comparando o hash do token e o e-mail autenticado.

### `platform_admins`

Equipe da Hype com funções de plataforma (Super Admin). Não dá acesso a dados de clientes (ADR-005).

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `user_id` | uuid | PK; FK `profiles` |
| `level` | text not null | `support` ou `superadmin` |
| `granted_by` | uuid not null |  |
| `granted_at` | timestamptz not null default now() |  |
| `revoked_at` | timestamptz |  |

**RLS:** nenhuma política para `authenticated`. Acesso só pelo servidor administrativo, com `aal2` obrigatório e auditoria.

## Grupo B — Estrutura organizacional e pessoas

### `departments`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `name` | text not null | 2 a 80; único por `(organization_id, parent_id, lower(name))` entre não arquivados |
| `parent_id` | uuid | FKc `departments`. Um trigger impede ciclos e profundidade acima de 6 |
| `head_person_id` | uuid | FKc `org_people` (on delete set null) |
| `created_at`, `updated_at`, `archived_at` | timestamptz | Arquivar exige zero pessoas e equipes ativas no departamento |

**RLS:** leitura para membros ativos. Escrita com `org.structure.manage`. Mudanças disparam o recálculo de escopo (ADR-005).

### `teams`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `department_id` | uuid not null | FKc `departments` |
| `name` | text not null | 2 a 80; único por organização entre não arquivados |
| `lead_person_id` | uuid | FKc `org_people` |
| `created_at`, `updated_at`, `archived_at` | timestamptz |  |

**RLS:** igual a `departments`.

### `job_positions`

Cargos da organização. Não concedem permissão (C-08 do diagnóstico).

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `name` | text not null | 2 a 80; único por organização |
| `seniority` | text | `intern`, `junior`, `mid`, `senior`, `lead`, `head`, `executive` |
| `sales_function` | text | `sdr`, `bdr`, `closer`, `account_manager`, `sales_manager` ou nulo. Usado pela E5 para escolher o modelo de scorecard |
| `description` | text | Até 2.000 caracteres |
| `created_at`, `updated_at`, `archived_at` | timestamptz |  |

### `org_people`

Pessoa no contexto da organização (ADR-006).

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `user_id` | uuid | FKc `organization_members (organization_id, user_id)`; único parcial por organização `where user_id is not null` |
| `full_name` | text not null | 2 a 120. **P** |
| `work_email` | citext | **P**; único parcial por organização entre pessoas ativas |
| `job_position_id` | uuid | FKc `job_positions` |
| `department_id` | uuid | FKc `departments` |
| `manager_person_id` | uuid | FKc `org_people`. Um trigger impede ciclos e a pessoa ser gestora de si mesma |
| `employment_status` | text not null default `'active'` | `active`, `on_leave`, `terminated` |
| `started_on`, `ended_on` | date | `ended_on` obrigatório se `terminated`; `check (ended_on >= started_on)` |
| `created_by` | uuid not null | FKc `organization_members` |
| `created_at`, `updated_at`, `archived_at` | timestamptz |  |

**Índices:** `(organization_id, manager_person_id)`, `(organization_id, department_id)`. **RLS:** RLS filtra linhas, não colunas. Por isso o organograma lê a view \`org\_people\_directory\` (nome, cargo, departamento, gestor e status), aberta a membros ativos, e a tabela base fica restrita a quem tem permissão. `work_email` e datas de vínculo exigem `people.person.read` com escopo. Escrita com `people.person.manage`. **Histórico:** mudanças de cargo, departamento e gestor ficam na auditoria na E1. Uma tabela de histórico própria entra na E5, quando avaliações precisarem do contexto da época.

### `team_memberships`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `team_id` | uuid not null | FKc `teams` |
| `person_id` | uuid not null | FKc `org_people` |
| `role_in_team` | text not null default `'member'` | `member` ou `lead` |
| `started_on` | date not null default current\_date |  |
| `ended_on` | date | Nulo = vínculo vigente |

**Índices:** único parcial `(team_id, person_id) where ended_on is null`. Uma pessoa pode estar em várias equipes ao mesmo tempo. **Regra:** encerrar o vínculo grava `ended_on` em vez de apagar a linha, o que preserva o histórico para métricas de equipe por período.

## Grupo C — Autorização (ADR-005)

### `permissions`

Catálogo global, sincronizado a partir do `permission-matrix.yaml`. Não pertence a tenant.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `key` | text | PK; `^[a-z_]+\.[a-z_]+\.[a-z_]+$` (ex.: `crm.deal.update`) |
| `domain` | text not null | Primeiro segmento da chave |
| `description` | text not null | Em português, exibida na tela de papéis |
| `allowed_scopes` | text\[\] not null | Subconjunto de `own`, `team`, `department`, `reports`, `org`. Ex.: `admin.*` aceita só `org` |
| `is_sensitive` | boolean not null default false | Permissões sensíveis nunca entram em papéis-modelo amplos |
| `requires_aal2` | boolean not null default false | Verdadeiro para `admin.*` |

**RLS:** leitura para `authenticated`. Escrita só por migration.

### `roles`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant. Os modelos da plataforma ficam no código (YAML), não no banco |
| `key` | text not null | Único por organização; `org_admin`, `manager`, `member`, `external_consultant` ou chave criada pelo admin |
| `name` | text not null | 2 a 60 |
| `description` | text |  |
| `is_system` | boolean not null default false | Papéis copiados do modelo; podem ser editados, mas `org_admin` não pode perder `admin.*` |
| `created_at`, `updated_at`, `archived_at` | timestamptz |  |

### `role_permissions`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `organization_id` | uuid not null | Tenant |
| `role_id` | uuid not null | FKc `roles`; PK parte 1 |
| `permission_key` | text not null | FK `permissions`; PK parte 2 |
| `scope` | text not null | Deve estar em `permissions.allowed_scopes` (trigger) |

### `member_roles`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `organization_id` | uuid not null | Tenant |
| `user_id` | uuid not null | FKc `organization_members` |
| `role_id` | uuid not null | FKc `roles` |
| `granted_by` | uuid not null |  |
| `granted_at` | timestamptz not null default now() |  |

**PK:** `(organization_id, user_id, role_id)`. **RLS (`roles`, `role_permissions`, `member_roles`):** leitura para membros ativos (cada um precisa saber o que pode fazer). Escrita com `admin.roles.manage`. Um trigger impede que alguém conceda a si mesmo um papel com permissões que não possui.

### `authz_scope_users` e `authz_scope_units`

Escopo pré-calculado. Mantido só pelo worker e por triggers. Nunca é editado pela aplicação.

| Tabela | Colunas | Significado de uma linha |
| --- | --- | --- |
| `authz_scope_users` | `organization_id`, `viewer_user_id`, `scope` (`team`, `department`, `reports`), `subject_user_id`, `computed_at` | O visualizador alcança os registros do usuário-sujeito naquele escopo |
| `authz_scope_units` | `organization_id`, `viewer_user_id`, `unit_type` (`team`, `department`), `unit_id`, `computed_at` | O visualizador alcança os registros ligados àquela equipe ou departamento (inclui subárvore) |

**PK:** todas as colunas exceto `computed_at`. **Índices:** `(organization_id, viewer_user_id, scope)`. **Regra:** `own` e `org` não são gravados (são triviais). Remoções de equipe, gestor ou papel apagam as linhas na hora, no mesmo trigger. Inclusões entram no recálculo assíncrono. **RLS:** nenhuma política para `authenticated`. As funções `private.visible_user_ids(permission)` e `private.visible_unit_ids(permission, unit_type)` leem essas tabelas como `security definer`.

### `access_grants`

Concessão temporária de acesso do suporte da plataforma.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `grantee_user_id` | uuid not null | FK `platform_admins(user_id)` |
| `permission_keys` | text\[\] not null | Subconjunto do catálogo; sem permissões sensíveis, a menos que o admin do cliente as marque explicitamente |
| `reason` | text not null | 20 a 1.000 caracteres; referência ao chamado |
| `is_emergency` | boolean not null default false | Emergência dispensa a aprovação prévia, mas notifica todos os `org_admin` na hora e expira em até 4 horas |
| `requested_at` | timestamptz not null default now() |  |
| `approved_by` | uuid | FKc `organization_members` (admin do cliente). Obrigatório se não for emergência |
| `approved_at`, `revoked_at` | timestamptz |  |
| `expires_at` | timestamptz not null | `check (expires_at <= requested_at + interval '72 hours')` |

**RLS:** admins do cliente leem, aprovam e revogam as concessões da própria organização. O suporte só cria pedidos, pelo servidor administrativo. Toda consulta feita sob concessão grava `access_grant_id` na auditoria.

## Grupo D — Plataforma

### `audit.audit_log`

Registro append-only de quem mudou o quê (conformidade). O histórico de negócio (ex.: etapas de um negócio) fica em tabelas próprias de cada domínio.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | bigint generated always as identity | PK |
| `organization_id` | uuid | Nulo só para eventos de plataforma |
| `occurred_at` | timestamptz not null default now() |  |
| `actor_type` | text not null | `user`, `service`, `agent`, `system` |
| `actor_user_id` | uuid | Sem FK, para sobreviver à exclusão do usuário; anonimizado pelo fluxo LGPD |
| `access_grant_id` | uuid | Preenchido em ações feitas sob concessão de suporte |
| `action` | text not null | `insert`, `update`, `delete` ou ação de domínio (ex.: `auth.login_failed`, `export.requested`) |
| `table_name`, `record_id` | text, uuid | Para mudanças de dados |
| `changed_columns` | text\[\] |  |
| `old_values`, `new_values` | jsonb | Colunas **S** mascaradas (`"***"`); só colunas alteradas |
| `request_id` | uuid | Correlaciona com os logs da aplicação |
| `ip`, `user_agent` | inet, text | **P** |

**Gravação:** trigger genérica em todas as tabelas de `public`, mais chamadas explícitas para ações sem mudança de dados (login, exportação, leitura sob concessão). **Proteção:** `revoke update, delete` de todos os papéis da aplicação. **RLS:** leitura com `admin.audit.read` (escopo `org`). **Crescimento:** particionar por mês quando passar de 10 milhões de linhas **\[Hipótese de limite\]**. **Retenção:** **\[Pendente\]** prazo a definir com o jurídico (L-18).

### `outbox_events`

Eventos de domínio gravados na mesma transação do comando (ADR-003 e ADR-011).

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id`, `organization_id` | uuid | PK; tenant |
| `event_type` | text not null | `dominio.entidade.verbo_passado` (ex.: `org.person.created`) |
| `event_version` | smallint not null default 1 | Versão do esquema da carga |
| `aggregate_type`, `aggregate_id` | text, uuid not null | Registro de origem |
| `payload` | jsonb not null | Validada por esquema Zod do evento. Sem dados **S** |
| `idempotency_key` | text not null | Único; consumidores usam essa chave para não processar duas vezes |
| `actor_user_id` | uuid |  |
| `occurred_at` | timestamptz not null default now() |  |
| `dispatched_at` | timestamptz | Preenchido quando o despachante envia o evento para a fila |

**Índices:** `(dispatched_at) where dispatched_at is null`. **RLS:** nenhuma política para `authenticated`. A aplicação só insere, por uma função `private.emit_event`. **Retenção:** linhas despachadas são apagadas após 30 dias; a fila arquiva o que for necessário para auditoria.

### `organization_entitlements`

Recursos e limites ligados ao plano da organização. Os planos e a cobrança entram na E4; na E1 existe só esta tabela, preenchida por seed.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `organization_id` | uuid not null | PK parte 1 |
| `feature_key` | text not null | PK parte 2 (ex.: `module.crm`, `limit.members`, `module.ai`) |
| `enabled` | boolean not null default true |  |
| `limit_value` | integer | Nulo = sem limite |
| `source` | text not null | `plan`, `override` ou `trial` |
| `valid_until` | timestamptz |  |
| `updated_at` | timestamptz |  |

**RLS:** leitura para membros ativos (a interface esconde módulos não contratados). Escrita só pelo servidor de billing ou por `platform_admins` de nível `superadmin`. **Regra:** o servidor checa a autorização e o entitlement em todo comando. O RLS não checa entitlement, para não esconder dados de um cliente que reduziu o plano.
