# 9. Plano de desenvolvimento por entregas

> Status: Recomendação; estimativas são hipóteses · Fonte: https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb

Proponho reordenar o roadmap do PRD em duas direções: trazer a camada de execução (o diferencial) para antes do CRM completo, e dar a cada entrega um critério de saída verificável, usado pela própria Hype antes de qualquer cliente. O MVP comercializável fica pronto ao fim da E4, estimado entre 20 e 28 semanas.

**\[Hipótese\]** Estimativas para 2 a 3 desenvolvedores experientes usando Claude Code, mais uma pessoa de produto e design em tempo parcial. Com equipe diferente, refazer (L-26).

| Entrega | Escopo | Critério de saída | Estimativa |
| --- | --- | --- | --- |
| E0 Especificação | Respostas às decisões D-01 a D-10; ADRs 001 a 012; glossário; dicionário de dados de E1 a E4; matriz de permissões; specs de E1 a E3 no formato 8.3; protótipos das 6 telas centrais; spikes de ADR-003 e ADR-011 | Todas as specs de E1 a E3 passam no teste “duas pessoas, mesma implementação” | 3 a 4 semanas |
| E1 Fundação | Repositório, CI, 3 ambientes; login, convite, recuperação, MFA; organizações, membros, pessoas, departamentos, equipes, linha de gestão; papéis e escopos; RLS com suíte pgTAP; auditoria; outbox e fila; entitlements básicos; casca do design system | 100% das tabelas com RLS; zero acesso cruzado nos testes; revisão de segurança interna sem achado crítico | 4 a 6 semanas |
| E2 Execução | Calendário e períodos; motor de métricas (lançamento manual); scorecards; metas; prioridades trimestrais com marcos; tarefas unificadas; issues; reunião semanal (pauta, to-dos, issues, registro); visão estratégica em formato próprio | A Hype conduz 4 reuniões semanais seguidas só no produto | 5 a 7 semanas |
| E3 CRM essencial | Contatos, empresas (N:N), negócios, pipelines, histórico de etapas, atividades, motivos de perda, campos personalizados, importação CSV, deduplicação por e-mail e documento; métricas automáticas do CRM alimentando scorecards | Pipeline da Hype migrado e operado no produto por 2 semanas; scorecard comercial preenchido sem digitação | 5 a 7 semanas |
| E4 Comercialização mínima | Assistente de onboarding com modelos por segmento; planos e entitlements; cobrança (pode ser semiautomática no piloto); acesso de consultor e suporte; LGPD mínima (aviso, DPA, exportação, pedido de exclusão, retenção); site público; observabilidade e backups testados | 3 a 5 clientes piloto pagantes ativos; restauração de backup testada | 3 a 4 semanas |
| E5 Performance e pessoas | Scorecard por função (SDR, BDR, closer, gestor); competências; ciclos de avaliação; PDI; 1:1; coaching; trilhas; contestação; regras de sensibilidade | Ciclo completo de avaliação rodado na Hype com auditoria de acesso | 6 a 8 semanas |
| E6 Carteiras | Contratos de clientes; Health Score configurável e explicável; riscos; renovações; expansão | Health Score com cobertura e evidências em 100% das contas ativas da Hype | 4 a 6 semanas |
| E7 Automações | Regras sobre eventos; ações; propostas e aprovações; logs; limites por organização | Teste de execução duplicada e de falha sem efeito colateral repetido | 4 a 6 semanas |
| E8 IA | Runtime, catálogo de ferramentas, classes de risco, custos, avaliações; 2 a 3 agentes; base de conhecimento com busca semântica | Taxa de aprovação de recomendações medida; zero ação fora de política nos testes | 6 a 8 semanas |
| E9 Integrações e enablement | HubSpot conforme D-02, e-mail, calendário, WhatsApp; playbooks; certificações | Sincronização com tratamento de conflito e reprocessamento | 6 a 10 semanas |

E5 a E9 podem ser reordenadas conforme o que os pilotos pedirem. A única ordem fixa é E0 → E1 → (E2 e E3) → E4, e E7 antes de E8, porque os agentes reutilizam propostas e fila das automações.
