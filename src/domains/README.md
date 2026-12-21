# domains

Um diretório por domínio (ADR-001). Cada domínio tem a mesma forma:

```
<dominio>/
├── index.ts      # única porta de entrada pública
├── commands/     # escritas: validam com Zod, chamam authorize(), aplicam a regra, gravam e emitem evento
├── queries/      # leituras
├── events/       # eventos que o domínio emite
├── types/        # tipos públicos
└── infra/        # adaptadores de repositório: demo (Etapas 1 a 5) e supabase (Etapa 6)
```

Regras:

- Outro módulo importa só `@/domains/<dominio>` (o `index.ts`). Importar arquivos internos de outro domínio é erro de lint.
- Dentro do domínio, use import relativo.
- Um domínio não lê os dados de outro: usa as consultas públicas dele ou reage aos eventos.
- Componentes visuais nunca chamam `infra/` diretamente.

Domínios previstos: `org` (pessoas, departamentos, equipes), `metrics` (métricas, metas, scorecards, objetivos), `execution` (prioridades, issues, reuniões, tarefas, visão), `crm`, `portfolio`, `performance`.
