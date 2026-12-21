# Design System — Hype Revenue OS

[Aprovado] 21/12/2026. O redesign visual foi aprovado pela Gabrielle. Ele muda só a aparência: abas, módulos, navegação, regras, dados e permissões continuam iguais.

## Princípio

A aparência vem dos tokens em `src/app/globals.css` e dos componentes de `src/components/ui` e `src/components/layout`. As telas usam os tokens (`bg-card`, `text-muted-foreground`, `border-primary`...). Não usam cores fixas. Para mudar o visual, mude os tokens, não as telas.

## Cores

| Token | Valor | Uso |
| --- | --- | --- |
| `--background` | `#0e1115` | Fundo da página |
| `--sidebar` | `#10131a` | Sidebar, menu do celular, rodapé |
| `--card` | `#171a21` | Cards e tabelas |
| `--surface-elevated` (`bg-elevated`) | `#1c2028` | Campos, menus, diálogos |
| `--secondary` / `--muted` | `#20242b` | Selos neutros, hover |
| `--border` / `--border-strong` | `#262a31` / `#363b45` | Contornos |
| `--foreground` / `--muted-foreground` | `#ededed` / `#8b919b` | Texto principal e secundário |
| `--primary` | `#28af60` (verde Hype) | Ação principal, item ativo, foco |
| `--brand-yellow` (`sun`) | `#fada38` | Atenção, faixa de demonstração |
| `--brand-red` / `--destructive` | `#e25050` / `#f06a6a` | Erro, fora da meta |
| `--accent` | `#15301f` | Destaque suave (linha atual, aviso) |

O texto sobre o verde é escuro (`#08130c`, contraste 6,7:1). Branco sobre o verde ficaria em 2,8:1 e não passaria no critério AA.

Os status de métrica (ADR-008) usam `--status-on-track` (verde `#3ccf7a`), `--status-at-risk` (amarelo), `--status-off-track` (vermelho `#f06a6a`) e `--status-no-data` (cinza). Cada status sempre leva ícone e texto, nunca só cor.

## Tipografia

- Títulos, botões e selos: **Space Grotesk** (`font-display`), 600 a 700.
- Texto: **DM Sans** (`font-sans`), 400 a 500.

## Forma e profundidade

- Raio base de 12px (`--radius`). Botões, campos e cards usam `rounded-xl`, painéis grandes `rounded-2xl`, e selos e abas são em pílula.
- Bordas de 1px na cor `--border`. A sombra `shadow-card` cria leve elevação e `shadow-pop` é usada em menus e diálogos.
- Caixas com borda e canto arredondado dentro de `<main>` recebem `bg-card` automaticamente (regra na camada base de `globals.css`).
- O cabeçalho é translúcido (`bg-background/80 backdrop-blur-xl`).
- Destaque de marca: `text-gradient-brand`, um degradê do verde ao amarelo, usado com moderação.

## Componentes

- **Botão**: `default` verde e sólido; `outline` com contorno sutil e hover verde; `accent` em verde suave; `destructive` em vermelho; `ghost`.
- **Selo**: fundo da cor a 10–12% com texto na cor (`accent`, `destructive`), ou contorno sutil (`outline`).
- **Item ativo** (sidebar, abas, filtros): verde, com filete à esquerda na sidebar.
- **Logo**: `BrandLogo`, o logo da Hype num quadro claro, para ficar legível no tema escuro.

## Capturas

As capturas de antes e depois estão em `docs/07-design/redesign-2026-12/`.
