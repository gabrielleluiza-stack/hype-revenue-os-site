# 5. Análise do banco relacional

> Fonte: https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb

As regras de modelagem da §12.1 e §12.11 estão certas (organização em tudo, `NUMERIC` para dinheiro, `timestamptz`, histórico sem sobrescrita, fórmulas versionadas). O problema é que o modelo listado não as cumpre em cinco pontos estruturais, e cerca de 125 das \~150 tabelas citadas ainda não têm colunas, chaves nem índices.

### 5.1 Problemas estruturais

1. **Pessoa versus usuário (L-01, C-06).** **\[Recomendação\]** Criar `org_people` (pessoa na organização: nome, cargo, departamento, gestor, situação de vínculo, `user_id` opcional). `organization_members` continua sendo o vínculo de acesso. Avaliações, PDIs, assentos, metas individuais e scorecards por função apontam para `org_people`, nunca para `profiles`.
2. **Integridade entre organizações não é aplicada.** O SQL da §19 declara `unique (organization_id, id)`, mas nenhuma FK usa esse par. `contacts.owner_id` referencia `profiles` e aceita um responsável de outra organização. **\[Recomendação\]** Toda FK entre tabelas de tenant é composta e inclui `organization_id` (exemplo abaixo).
3. **Relações polimórficas sem integridade.** `tasks` (“entidade relacionada”), `notes`, `activities`, `record_history` e `custom_property_values` apontam para “qualquer registro”. Um par `entity_type` + `entity_id` não tem FK. **\[Recomendação\]** Para alvos poucos e conhecidos, uma coluna FK por alvo com `check` de exatamente um preenchido; para alvos muitos, tabelas de vínculo por alvo. ADR-010.
4. **Entidades duplicadas (C-04, C-05).** Unificar tarefas e unificar métricas e metas, como descrito na seção 3.
5. **Nome em conflito.** `subscriptions` (contrato recorrente do cliente final, em Portfolio) e `organization_subscriptions` (assinatura do SaaS). **\[Recomendação\]** Renomear a primeira para `customer_contracts` e movê-la para o CRM (L-16).

### 5.2 Exemplo corrigido da fundação

```sql
-- Responsável precisa ser membro da MESMA organização
create table public.contacts (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  owner_user_id   uuid,
  full_name       text not null,
  email           citext,
  lifecycle_stage text not null default 'lead',
  custom_fields   jsonb not null default '{}',
  created_by      uuid not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  archived_at     timestamptz,
  unique (organization_id, id),
  foreign key (organization_id, owner_user_id)
    references public.organization_members (organization_id, user_id),
  foreign key (organization_id, created_by)
    references public.organization_members (organization_id, user_id)
);

-- Política: função em schema NÃO exposto pela API, search_path vazio,
-- chamada dentro de (select ...) para ser avaliada uma vez por consulta
create policy contacts_select on public.contacts
for select to authenticated
using ( organization_id in (select private.current_user_org_ids()) );
```

As orientações de política seguem a documentação do Supabase: funções `security definer` nunca em schema exposto, `search_path` fixado e chamadas envolvidas em `select` para cache por instrução ([RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [desempenho de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security-performance)).

### 5.3 Tabelas que faltam

| Domínio | Tabelas ausentes | Motivo |
| --- | --- | --- |
| Identidade e organização | `org_people`, `reporting_lines` (ou `manager_person_id` com histórico), `position_history`, `access_grants` (suporte e consultor) | L-01, L-04, C-07 |
| Calendário | `org_calendars`, `periods` (semana, trimestre, ano fiscal) | L-08 |
| Métricas | `metric_definitions` (+ versões), `metric_values` em substituição a `metric_entries`/`goal_progress` | L-02, C-05 |
| CRM | `contact_companies` (N:N com papel), `deal_stage_history`, `lost_reasons`, `customer_contracts`, `contract_items`, `tags`, `attachments` | L-09, L-10, L-16 |
| Conhecimento | `documents`, `document_versions`, `document_chunks` (com vetor), `playbooks` | L-14 |
| Command Center | `dashboards`, `dashboard_widgets`, snapshots periódicos | L-15 |
| Plataforma | `entitlements` (recurso por organização), `feature_flags`, `notification_preferences`, `files`, `import_jobs`, `export_jobs` | L-20 a L-23 |
| IA | `action_proposals` (unifica aprovações de agentes e automações), `agent_tool_calls`, `ai_provider_configs` | Seção 7 |
| LGPD | `processing_activities`, `data_subject_requests`, `legal_holds` | L-18 |

### 5.4 Decisões de modelagem que proponho como padrão

| Tema | **\[Recomendação\]** |
| --- | --- |
| Campos personalizados (L-11) | Coluna `custom_fields jsonb` em cada entidade extensível, validada no servidor contra `custom_property_definitions` (tipo, obrigatoriedade, opções). Índices de expressão criados sob demanda para campos filtráveis. Troca o EAV da §12.3, que complica relatórios |
| Lead versus contato | Lead é um estágio de ciclo de vida do contato, não uma tabela. Evita conversão e duplicação |
| Estados | `text` com `check` (como no PRD) ou tabelas de referência quando a organização puder configurar. Evitar tipos `enum` do Postgres, que são difíceis de alterar |
| Auditoria | Duas camadas: trigger append-only genérica para “quem mudou o quê” (conformidade) e eventos de domínio para histórico de negócio (ex.: `deal_stage_history`). ADR-012 |
| Exclusão | `archived_at` como padrão para dados de negócio; exclusão física só por fluxo LGPD, com registro |
| Histórico de métricas | Lançamentos imutáveis; correção é nova linha com `supersedes_id` e motivo |
| Moeda | `currency char(3) default 'BRL'` em todo valor monetário desde já (L-24) |
| Colunas padrão | `organization_id`, `created_by`, `created_at`, `updated_at` e `archived_at` em toda tabela de negócio |
| Crescimento | Particionar por tempo `audit_logs`, `agent_messages`, `activities` e `metric_values` quando os volumes de L-17 justificarem |

Com essas correções, o dicionário de dados completo (colunas, tipos, chaves e índices) passa a ser o artefato central da Etapa 0, antes de qualquer migration além da fundação.
