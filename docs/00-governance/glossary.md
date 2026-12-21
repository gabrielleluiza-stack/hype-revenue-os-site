# Glossário oficial: termos EOS e nomes do Hype Revenue OS

> Status: Aprovado (D-11, 19/12/2026) — obrigatório · Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

A coluna “Nome no produto” passa a ser a nomenclatura oficial na interface, nos documentos e no código. Os nomes são propostas: podem mudar, desde que não sejam tradução literal de uma marca.

| Conceito | Termo EOS a evitar | Marca? | Nome no produto | Código |
| --- | --- | --- | --- | --- |
| Documento estratégico | V/TO, Vision/Traction Organizer | ® | Plano Estratégico | `strategic_plan` |
| Valores | Core Values | Não listada | Valores | `values` |
| Propósito e nicho | Core Focus, Core Target | ™ | Propósito e Nicho | `purpose`, `niche` |
| Meta de longo prazo | 10-Year Target | ™ | Meta de Longo Prazo | `long_term_goal` |
| Cenário em 3 anos | 3-Year Picture | ™ | Cenário de 3 Anos | `three_year_outlook` |
| Plano anual | 1-Year Plan | Não listada | Plano Anual | `annual_plan` |
| Diferenciais | 3 Uniques | ™ | Diferenciais | `differentiators` |
| Prioridades do trimestre | Rocks | Não listada, mas central na marca | Prioridades Trimestrais | `priorities` |
| Indicadores semanais | Scorecard, EOS Scorecard | “EOS Scorecard” ™ | Painel Semanal de Indicadores | `scorecards` |
| Lista de problemas | Issues List | Não listada | Lista de Issues | `issues` |
| Método de resolução | IDS, Issues Solving Track | ® / ™ | Resolução de Issues (etapas próprias: Entender, Decidir, Agir) | `issue_resolution` |
| Reunião semanal | Level 10 Meeting, L10 | ® | Reunião Semanal de Gestão (blocos e tempos configuráveis pela empresa) | `meetings` |
| Tarefas da reunião | To-Dos | Não listada | Tarefas | `tasks` |
| Mapa de funções | The Accountability Chart | ® | Mapa de Responsabilidades | `responsibility_map`, `seats` |
| Avaliação de valores e função | The People Analyzer, GWC | ® | Avaliação de Aderência (critérios próprios, não o trio GWC) | `fit_assessments` |
| Papéis de liderança | Visionary, Integrator | ™ | Líder Estratégico, Líder Operacional | `strategic_lead`, `operational_lead` |
| Conversa trimestral | Quarterly Conversation | ™ | 1:1 Trimestral | `one_on_ones` |
| Planejamento trimestral e anual | Quarterly Pulsing, Focus Day, Vision Building | ® | Planejamento Trimestral, Planejamento Anual | `planning_sessions` |
| Os seis pilares | Six Key Components, Vision/People/Data/Issues/Process/Traction Component | ® | Não apresentar como “6 componentes”. Usar os domínios do produto | — |
| Execução | Traction | ® | Execução | `execution` |
| Documentação de processos | 3-Step Process Documenter | ™ | Processos | `processes` |
| Delegação | Delegate and Elevate | ® | Não usar | — |
| Horizonte de 90 dias | 90-Day World | ® | Não usar como nome. “Ciclo trimestral” | `cycles` |

“Não listada” significa que o termo não aparece na lista pública de marcas da EOS Worldwide, e não que é seguro. “Rocks” e “Scorecard” são citados pela própria EOS como linguagem EOS ([fonte](https://www.eosworldwide.com/blog/bts-eos-language)). Por isso, “Rocks” também fica fora da interface.

**Consequência no modelo de dados.** A coluna `organizations.terminology_profile` e o perfil `eos` deixam de existir. Os rótulos da interface vêm do arquivo de textos da aplicação (pt-BR) com a nomenclatura acima. Os nomes de tabela do PRD que usam termos EOS (`rocks`, `rock_*`, `accountability_seats`) são substituídos pelos nomes da coluna “Código”.

**\[Recomendação\] Validação jurídica antes do lançamento.** Contratar um advogado de propriedade intelectual para quatro verificações: busca no INPI das marcas EOS registradas no Brasil; revisão de telas, modelos de onboarding, site e anúncios contra o glossário; confirmação de que nenhuma pessoa da equipe está vinculada aos termos de uso da EOS Worldwide de forma que restrinja o projeto; e orientação sobre se e como mencionar a EOS em conteúdos comparativos. Custo e prazo dependem do escritório; o prazo ideal é durante a E4, antes do primeiro piloto pago.
