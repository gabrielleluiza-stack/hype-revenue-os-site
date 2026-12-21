# core

Base transversal, sem regra de negócio (ADR-001). Não importa `domains`, `capabilities`, `app` nem `components`; o lint bloqueia.

| Pasta | Etapa | Responsabilidade |
| --- | --- | --- |
| `config/` | 0 | Leitura e validação do `.env.local`; trava do modo demo em produção |
| `tenant/` | 2 | Organização ativa (vem da URL `/app/[org]`), conferida contra os vínculos do usuário |
| `identity/` | 2 / 6 | Sessão: adaptador `demo` (perfil escolhido, sem segurança) e adaptador `supabase` (Auth real) |
| `authorization/` | 2 | `authorize(ctx, permissão, recurso)` lendo `docs/05-security/permission-matrix.yaml` (ADR-005), via código gerado |
| `data/` | 2 | Escolhe o adaptador de repositório conforme `DATA_SOURCE` |
| `events/`, `audit/`, `notifications/` | 2+ | Eventos de domínio, histórico e avisos no app |
