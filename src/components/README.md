# components

- `ui/`: componentes do shadcn/ui (estilo new-york), com o tema da Hype em `src/app/globals.css`. Para adicionar outros: `npx shadcn@latest add <nome>`.
- `layout/`, `data-display/`, `feedback/`: entram a partir da Etapa 1.

Componentes recebem dados prontos por props e chamam Server Actions. Nunca acessam repositórios nem `process.env`.

Regra do produto: nenhum botão sem comportamento. Todo botão executa um comando, navega, ou abre algo que explica por que a ação ainda não existe.
