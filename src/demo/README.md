# demo

Modo demonstração (D-12). Nada aqui é banco de dados nem tem segurança de produção.

- `schema.ts`: tipos das tabelas, com os nomes exatos de `docs/04-data/data-dictionary-foundation.md`.
- `fixtures/`: dados fictícios. Duas organizações (Nuvem Ágil Software, 26 pessoas; Litoral Dados, 9), para testar isolamento. Ids determinísticos.
- `seed.ts`: monta o banco inicial, incluindo cópias dos papéis-modelo de `permission-matrix.yaml` em cada organização.
- `store.ts`: arquivo JSON em `.demo-data/` (fora do Git; `DEMO_DATA_DIR` muda a pasta). `npm run demo:reset` ou a tela Configurações > Dados de demonstração voltam ao início.
- Próximas etapas: `generators/` para séries temporais (semente fixa, datas relativas a hoje).

Quem lê esta pasta: os adaptadores `infra/demo` de cada domínio e, em `core`, a sessão, a organização ativa e o contexto de autorização. Na Etapa 6 cada um ganha o adaptador Supabase.

Regras: nomes e e-mails claramente fictícios (domínios `.example`), nenhum dado real de cliente, nomenclatura sempre conforme `docs/00-governance/glossary.md`, sem material de metodologias de terceiros.
