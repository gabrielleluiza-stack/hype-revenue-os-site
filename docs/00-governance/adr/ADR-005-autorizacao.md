# ADR-005 — Autorização em três eixos: ação, escopo e sensibilidade

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026.

**Decisão.**

1. **Catálogo de permissões** no formato `dominio.recurso.acao`, definido em `docs/05-security/permission-matrix.yaml`. Uma migration sincroniza o catálogo com a tabela `permissions`. Permissão fora do catálogo não existe.
2. **Papéis por organização.** Os papéis-modelo da plataforma (`org_admin`, `manager`, `member`, `external_consultant`) são copiados para cada organização na criação. O admin pode ajustar as cópias e criar novos papéis. Um membro pode ter vários papéis.
3. **Escopo por concessão.** Cada par (papel, permissão) tem um escopo: `own`, `team`, `department`, `reports` ou `org`. A permissão efetiva de um membro é o maior escopo entre seus papéis, na ordem `own` < `team` < `department` < `reports` < `org`. `reports` e `department` não estão contidos um no outro, então o efetivo é a união dos conjuntos.
4. **Escopo pré-calculado.** As tabelas `authz_scope_users` e `authz_scope_units` guardam, para cada usuário, quais usuários, equipes e departamentos ele alcança em cada escopo. Triggers enfileiram o recálculo quando mudam papéis, equipes, departamentos ou a linha de gestão, e o worker recalcula em menos de 1 minuto. Até o recálculo terminar, vale o escopo anterior (mais restritivo em caso de remoção, porque remoções também apagam linhas na hora).
5. **RLS.** As políticas usam funções `security definer` em `private`, com `search_path = ''`, sempre chamadas dentro de `select` para cache por instrução. Exemplo: `owner_user_id = any ((select private.visible_user_ids('crm.deal.read'))::uuid[])`. A organização ativa vem de `current_setting('app.active_org_id')`, aplicada pela camada de ADR-003 e conferida contra `organization_members`.
6. **Sensibilidade.** Recursos marcados `is_sensitive` (avaliações, PDI, notas de 1:1, notas privadas, gravações) têm políticas próprias: nota privada só para o autor; avaliação para avaliado, avaliador e linha de gestão, ou para quem tiver a permissão explícita com escopo. `org_admin` não recebe permissões sensíveis por padrão.
7. **Consultor externo e suporte.** O consultor da Hype é membro do tipo `external_consultant`, com `expires_at` obrigatório. O suporte da plataforma só lê dados de uma organização com uma `access_grants` ativa: motivo, aprovação do admin do cliente e validade máxima de 72 horas. Toda leitura sob concessão é auditada com o id da concessão.
8. **MFA.** Qualquer papel com permissão `admin.*` exige `aal2`. A exigência é aplicada no servidor e em políticas restritivas no banco.
9. **Servidor.** `core/authorization` expõe `authorize(ctx, permission, resource?)`, que retorna permitido ou negado com o motivo. Recurso fora do escopo responde 404, não 403, para não revelar que o registro existe.

**Testes.** A matriz YAML gera os testes pgTAP e de serviço: um cenário positivo e um negativo por célula (permissão × papel × escopo).

**Consequências.** Escopos novos exigem ADR. Campos sensíveis dentro de entidades comuns (ex.: valor de negócio oculto para alguns papéis) ficam fora deste ADR e devem ser tratados quando surgir a necessidade.
