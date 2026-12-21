# Registro de decisões

> Status: vivo. Toda decisão nova ou alterada entra aqui com data, quem decidiu e impacto. Fonte das decisões de 19/12/2026: [Diagnóstico do PRD](https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb) e [ADRs 001–008](https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1).

Rótulos usados em todo o repositório:

- **[Aprovado]**: decidido pela Gabrielle. Mudar exige nova entrada aqui, com justificativa e impacto.
- **[Recomendação]**: proposta técnica ainda não aprovada explicitamente. Pode ser seguida, mas não é contrato.
- **[Hipótese]**: suposição sem evidência. Precisa ser validada antes de virar regra.
- **[Pendente]**: falta decisão. Não implemente nada que dependa dela.

## Decisões de produto

| ID | Data | Decisão | Status | Impacto |
| --- | --- | --- | --- | --- |
| D-01 | 19/12/2026 | MVP com CRM próprio enxuto | [Aprovado] | E3, modelo de CRM |
| D-02 | 19/12/2026 | HubSpot só como integração futura; fora do escopo atual (nem migração) | [Aprovado] | E9 |
| D-03 | 19/12/2026 | Comprador e usuário principal: empresas de software com time pequeno | [Aprovado] | MVP, preço, onboarding |
| D-04 | 19/12/2026 | Metodologia EOS como base oficial do produto | [Aprovado], condição de licença substituída pela D-11 | Todo o produto |
| D-11 | 19/12/2026 | Sem licença EOS e sem ser EOS Implementer. EOS é a base conceitual; nomenclatura própria; nenhum material ou marca da EOS Worldwide | [Aprovado] | Glossário obrigatório, UI, código, material comercial ([ip-eos.md](ip-eos.md)) |
| D-05 | — | Tamanho, perfil e orçamento da equipe | [Pendente] | Datas do roadmap |
| D-06 | — | Em que casos a Hype acessa dados de clientes | [Pendente]; o modelo atual (concessão temporária de até 72h) é [Recomendação] | ADR-017, contratos |
| D-07 | — | Provedores de IA e política de dados | [Pendente] | E8, LGPD |
| D-08 | — | Gateway de pagamento e nota fiscal | [Pendente] | E4 |
| D-09 | — | Domínio e marca do SaaS separados da consultoria | [Pendente] | E4, site |
| D-10 | — | Metas não funcionais: volumes, disponibilidade, RPO e RTO | [Pendente] | Plano do Supabase, particionamento |
| L-18 | — | Prazos de retenção (auditoria, eventos, ex-colaboradores) | [Pendente], jurídico | E4 |
| PI-01 | — | Validação jurídica de PI (marcas EOS, termos de uso) antes do primeiro piloto pago | [Pendente], recomendada | Material comercial |
| D-12 | 20/12/2026 | Modo demonstração local (`DATA_SOURCE=demo`): dados fictícios, sem banco e sem autenticação real, sempre sinalizado na tela e bloqueado com `NODE_ENV=production`. Ferramenta de desenvolvimento e apresentação, sem valor de segurança; o caminho de produção continua sendo ADR-002 a ADR-005 | [Aprovado] (plano técnico da aplicação local) | Etapas 0 a 5 do plano local |
| D-13 | 20/12/2026 | Exceção à regra “especificação antes de código”: construir já as interfaces funcionais de todos os módulos (CRM, Performance, Carteiras, Automações, Agentes de IA), sobre o modo demonstração. Regras de negócio desses módulos sem spec aprovada são [Hipótese], ficam documentadas no PR e serão ajustadas quando a spec for aprovada. A nomenclatura do glossário (D-11) continua obrigatória | [Aprovado] pela Gabrielle no thread do plano técnico | Etapas 3 a 5 do plano local; CLAUDE.md §1 |
| D-14 | 20/12/2026 | Escopo `department` de quem vê: o departamento da própria pessoa (`org_people.department_id`) e os que ela chefia (`departments.head_person_id`), cada um com a subárvore. Era o item AZ-01 | [Aprovado] pela Gabrielle | Cálculo de `authz_scope_units` nas migrations da Fundação; `src/core/authorization/context.ts` |
| D-15 | 20/12/2026 | A interface atribui um papel por membro. O modelo continua aceitando vários (`member_roles`). Era o item AZ-02 | [Aprovado] pela Gabrielle | Tela Configurações > Papéis e permissões |
| D-16 | 20/12/2026 | As telas do modo demonstração valem como o protótipo navegável que a spec da E2 pede antes da implementação das telas 1, 3, 5 e 6 (seção 7). Cada tela nova é aprovada no PR que a traz | [Aprovado] pela Gabrielle | Spec E2, seção 7; PRs das etapas 3A a 3E |
| D-17 | 20/12/2026 | Quem é dono de uma linha do painel semanal lança e corrige o valor dessa linha, mesmo com escopo `own` em `metrics.value.enter` e sujeito equipe ou departamento. A janela da RN-EXE-011 e o motivo da RN-EXE-010 continuam valendo. Era o item MT-01 | [Aprovado] pela Gabrielle | Política de RLS de `metric_values` (inserção também quando o usuário é `scorecard_items.owner_user_id` do mesmo métrica e sujeito); `src/domains/metrics/queries/scorecard.ts` |
| D-18 | 21/12/2026 | Em `tasks`, `meeting_id` é contexto e fica fora da regra de vínculo único: `check (num_nonnulls(priority_id, issue_id, goal_id) <= 1)`. Uma tarefa da reunião pode ter `meeting_id` e `issue_id` (RN-EXE-043, HU-EXE-10). Era o item EX-04 | [Aprovado] na especificação da E2, com emenda ao ADR-007 | Dicionário E2 (`tasks`); ADR-007; migration de `tasks` |

## Decisões de arquitetura

| ID | Data | Decisão | Status |
| --- | --- | --- | --- |
| ADR-001 | 19/12/2026 | Monólito modular em Next.js (App Router), camadas core/domains/capabilities com fronteiras checadas por lint | [Aprovado] |
| ADR-002 | 19/12/2026 | Supabase como plataforma de dados e autenticação | [Aprovado] |
| ADR-003 | 19/12/2026 | Toda escrita passa por comandos de domínio no servidor. Opção A (conexão direta + RLS com `set local role`) ou B (RPC) foi testada em spike em 20/12/2026: as duas passaram; recomendação A com salvaguardas ([relatório](../03-architecture/spikes/adr-003-spike.md)) | [Aprovado]; Opção A com 4 salvaguardas escolhida em 21/12/2026 |
| ADR-004 | 19/12/2026 | Multi-tenancy em banco compartilhado com RLS forçado e FKs compostas | [Aprovado] |
| ADR-005 | 19/12/2026 | Autorização em três eixos: ação, escopo e sensibilidade | [Aprovado] |
| ADR-006 | 19/12/2026 | Pessoa da organização (`org_people`) separada de usuário | [Aprovado] |
| ADR-007 | 19/12/2026 | Entidade única de tarefas | [Aprovado] |
| ADR-008 | 19/12/2026 | Motor único de métricas e metas | [Aprovado] |
| ADR-011 | 21/12/2026 | Worker e fila: outbox com fan-out para pgmq na mesma transação; consumidores TypeScript numa rota interna da Vercel disparada por pg_cron a cada 5 s ([ADR](adr/ADR-011-worker-e-fila.md)) | [Aprovado] 21/12/2026 |

## Especificações

| Documento | Data | Status |
| --- | --- | --- |
| Dicionário de dados da Fundação | 19/12/2026 | [Aprovado] com os ADRs |
| Matriz de permissões (Fundação + E2) | 19/12/2026 | [Aprovado] |
| Especificação da E2 (Execução) | 19/12/2026 | [Aprovado] |
| `permission-matrix.yaml` | 20/12/2026 | Gerado a partir da matriz aprovada. `allowed_scopes` e `scope_columns` são [Recomendação] até a primeira revisão de código |
| Lista inicial de métricas | — | Usa a lista da ADR-008 até a Gabrielle enviar a dela |
