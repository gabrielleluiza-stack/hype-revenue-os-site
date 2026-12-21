# Hype Revenue OS

SaaS multiempresa da Hype Consultorias para transformar estratégia em execução.

Status em 21/12/2026: ADRs 001–008, Fundação e E2 aprovados. No modo demonstração já funcionam Configurações (pessoas, estrutura, papéis) e, da Execução, ciclos trimestrais, prioridades, o Painel Semanal de Indicadores, o catálogo de métricas com metas (módulo Metas), as issues da equipe com top 3, Minhas tarefas , a Reunião Semanal de Gestão (séries, condução com dados da equipe, notas e ata), os objetivos em árvore com status pela métrica, o Plano Estratégico com versões e comparação, e o Command Center. Com isso, a E2 está completa no modo demonstração. A ADR-003 (opção A com salvaguardas) e a ADR-011 (worker e fila) foram aprovadas em 21/12/2026, então as migrations da Fundação estão liberadas.

- Regras para o Claude Code e para quem desenvolve: [CLAUDE.md](CLAUDE.md)
- Decisões: [docs/00-governance/decision-log.md](docs/00-governance/decision-log.md)
- Pendências: [docs/00-governance/open-items.md](docs/00-governance/open-items.md)
- Nomenclatura obrigatória: [docs/00-governance/glossary.md](docs/00-governance/glossary.md)

Documentos de origem (Claude Docs): [Diagnóstico do PRD](https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb) · [ADRs e dicionário da Fundação](https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1) · [Matriz de permissões e spec da E2](https://claude.ai/artifact/TfKpzDNECihGXUYiWpawrR) · [Plano técnico da aplicação local](https://claude.ai/artifact/NxdGNxgy6UuavjpARZyXdG). O repositório é a fonte; mudanças nos docs entram por PR.

## Rodar localmente

Nesta fase o projeto roda só no seu computador: sem domínio, hospedagem ou serviço pago.

Requisito: [Node.js](https://nodejs.org) 22 ou superior.

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Opcional: `npm run setup` cria um `.env.local` para ajustar a configuração.

| `DATA_SOURCE` | O que é | Segurança |
| --- | --- | --- |
| `demo` (padrão) | Dados fictícios de uma empresa de software. Alterações ficam só no seu computador | **Nenhuma.** Não há login real. Serve para ver a experiência |
| `supabase` | Supabase local com login por e-mail e senha e isolamento entre organizações no banco | Real (etapa do Supabase) |

O modo `demo` se recusa a iniciar com `NODE_ENV=production`. Use `npm run dev` para a demonstração.

## Comandos

| Comando | Para quê |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run demo:reset` | Apaga as alterações feitas na demonstração (pasta `.demo-data/`) e volta aos dados iniciais |
| `npm run gen:permissions` | Gera `src/core/authorization/matrix.generated.ts` a partir de `docs/05-security/permission-matrix.yaml` |
| `npm run check:permissions` | Falha se o arquivo gerado estiver desatualizado em relação ao YAML |
| `npm run lint` | Lint, incluindo as fronteiras entre módulos (ADR-001) |
| `npm run lint:terms` | Falha se termos proibidos pelo glossário (D-11) aparecerem em `src/`, `supabase/`, `tests/` ou `public/` |
| `npm run typecheck` | Checagem de tipos |
| `npm run test` | Testes unitários (Vitest) |
| `npm run test:e2e` | Testes de navegador (Playwright) em desktop, tablet e celular. Na primeira vez: `npx playwright install chromium` |
| `npm run check` | Tudo acima, menos e2e, mais o build |

## Estrutura

```
src/
├── app/            rotas
├── core/           configuração, organização ativa, sessão, autorização, auditoria, eventos
├── domains/        um diretório por domínio, só com spec [Aprovado]
├── capabilities/   automações, agentes, integrações
├── components/     ui (shadcn/ui, tema Hype) e componentes compartilhados
├── demo/           dados demonstrativos
└── lib/            utilitários
docs/               governança, produto, specs, arquitetura, dados, segurança, IA
```
