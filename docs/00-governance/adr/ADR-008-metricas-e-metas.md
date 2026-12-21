# ADR-008 — Motor único de métricas e metas

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026. A especificação detalhada vem antes da E2.

**Decisão.**

1. **Definição** (`metric_definitions`, versionada): chave, nome, unidade (`count`, `currency`, `percent`, `duration`, `number`), direção (`higher_is_better` ou `lower_is_better`), periodicidade (`week`, `month`, `quarter`), agregação e fonte.
2. **Fontes:**
   - `manual`: lançamento humano;
   - `system`: uma calculadora do catálogo da plataforma, com parâmetros validados (ex.: `crm.deals_won_value` com pipeline e responsável);
   - `formula`: combinação de outras métricas (ex.: conversão = ganhos / oportunidades).

   Nunca SQL livre escrito por cliente.
3. **Meta** (`metric_targets`): métrica + sujeito (organização, departamento, equipe ou pessoa) + período + valor-alvo + limites de alerta. Não existe outro lugar para guardar alvo numérico.
4. **Valores** (`metric_values`): imutáveis, um por métrica, sujeito e período vigente. Uma correção é uma nova linha com `supersedes_id` e motivo. Cada valor guarda a versão da definição que o produziu. Métricas de sistema são recalculadas pelo worker ao longo do período e congeladas no fechamento.
5. **Scorecard** é uma lista ordenada de métricas com dono (`scorecards`, `scorecard_items`), não um sistema de metas paralelo.
6. **Objetivos** (`goals`): resultado, atividade, qualidade, desenvolvimento ou estratégico, com hierarquia por `parent_goal_id`. Um objetivo mensurável aponta para uma métrica e uma meta. Um objetivo qualitativo usa critério de sucesso textual e avaliação humana. Prioridades trimestrais podem se ligar a objetivos.
7. **Períodos** vêm de `org_periods`, gerado a partir do fuso, do início da semana e do mês de início do ano fiscal da organização.
8. **Status** (`on_track`, `at_risk`, `off_track`, `no_data`) é calculado a partir do valor, da meta, dos limites e da direção. Sem valor, o status é `no_data`, nunca “no prazo”.

**Catálogo inicial para empresas de software (D-03) \[Hipótese, validar com os pilotos\]:** novos leads, reuniões agendadas, oportunidades criadas, taxa de conversão por etapa, valor ganho, ciclo médio de venda, MRR novo (manual até a E6), churn de MRR (manual até a E6), tarefas vencidas.

**Consequências.** Command Center, Sales Performance e Health Score passam a ler a mesma tabela de valores. As tabelas `goal_progress`, `metric_entries` e `metric_sources` do PRD deixam de existir.
