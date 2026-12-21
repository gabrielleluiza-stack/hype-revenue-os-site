# ADR-006 — Pessoa da organização separada de usuário

> Fonte: https://claude.ai/artifact/2EHA4JtpqjxGs4MCKT4LA1

**Status:** Aprovado em 19/12/2026.

**Decisão.**

1. `profiles` é a identidade global de login: nome, e-mail, avatar. Ela não guarda nenhum dado de trabalho.
2. `organization_members` é o vínculo de acesso de um usuário com uma organização.
3. `org_people` é a pessoa no contexto da organização: cargo, departamento, gestor e vínculo. `user_id` é opcional, para incluir pessoas sem login no organograma.
4. Tudo que é sobre a pessoa como profissional aponta para `org_people`: assentos de responsabilidade, metas individuais, scorecards por função, avaliações, PDI e 1:1. Tudo que é sobre quem opera o sistema aponta para `organization_members (organization_id, user_id)`: responsável por negócio, responsável por tarefa, autor.
5. Remover o acesso de um membro não apaga a pessoa. O status da pessoa é independente: `active`, `on_leave` ou `terminated`.
6. Cada usuário tem no máximo uma pessoa por organização.

**Consequências.** Uma pessoa que muda de empresa não leva seu histórico de avaliações. Isso está certo para a LGPD, porque a empresa é a controladora desses dados. Telas de pessoas e de usuários são diferentes. O convite de um usuário pode criar ou vincular uma pessoa.
