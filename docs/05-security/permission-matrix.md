# 1. Matriz de permissões

> Status: Aprovado (19/12/2026) · Fonte: https://claude.ai/artifact/TfKpzDNECihGXUYiWpawrR

Cada célula é o escopo padrão do papel-modelo (ADR-005): `org`, `department` (departamento e subárvore), `team` (equipes de que a pessoa participa), `reports` (linha de gestão), `own` (sou responsável ou criador) ou — (sem permissão). A organização pode editar as cópias dos papéis, dentro de `allowed_scopes`.

### 1.1 Fundação

| Permissão | O que permite | Admin | Gestor | Membro | Consultor externo |
| --- | --- | --- | --- | --- | --- |
| `admin.organization.update` | Editar nome, fuso, semana, ano fiscal | org | — | — | — |
| `admin.members.manage` | Convidar, suspender, remover membros | org | — | — | — |
| `admin.roles.manage` | Criar e editar papéis; atribuir papéis | org | — | — | — |
| `admin.audit.read` | Ler a auditoria | org | — | — | — |
| `admin.access_grants.manage` | Aprovar e revogar acesso do suporte | org | — | — | — |
| `admin.data.export` | Exportar todos os dados da organização | org | — | — | — |
| `org.structure.manage` | Departamentos, equipes, cargos, vínculos de equipe | org | — | — | — |
| `people.person.read` | Dados completos de pessoas (e-mail, datas) | org | reports | own | — |
| `people.person.manage` | Criar e editar pessoas, gestor, departamento | org | — | — | — |

O diretório (`org_people_directory`: nome, cargo, departamento, gestor) é visível a todos os membros ativos e não depende de permissão.

### 1.2 E2 — métricas e execução

| Permissão | O que permite | Admin | Gestor | Membro | Consultor externo |
| --- | --- | --- | --- | --- | --- |
| `execution.cycle.manage` | Criar, abrir e encerrar ciclos trimestrais | org | — | — | — |
| `execution.plan.read` | Ler o Plano Estratégico | org | org | org | org |
| `execution.plan.manage` | Editar e publicar o Plano Estratégico | org | — | — | — |
| `metrics.definition.manage` | Criar e editar definições de métricas | org | department | — | — |
| `metrics.target.manage` | Definir metas numéricas por período | org | department | — | — |
| `metrics.value.read` | Ler valores e histórico | org | department | team | org |
| `metrics.value.enter` | Lançar e corrigir valores manuais | org | department | own | — |
| `metrics.scorecard.read` | Ver painéis semanais | org | department | team | org |
| `metrics.scorecard.manage` | Montar painéis e escolher donos de linha | org | department | — | — |
| `execution.goal.read` | Ver objetivos | org | org | org | org |
| `execution.goal.manage` | Criar e editar objetivos | org | department | own | — |
| `execution.priority.read` | Ver prioridades trimestrais | org | org | org | org |
| `execution.priority.create` | Criar prioridades e definir responsável | org | department | — | — |
| `execution.priority.update` | Atualizar status, marcos e progresso | org | department | own | — |
| `execution.priority.close` | Encerrar como concluída ou não concluída | org | department | — | — |
| `execution.issue.read` | Ver issues | org | department | team | org |
| `execution.issue.create` | Registrar issue | org | department | team | org |
| `execution.issue.resolve` | Priorizar, resolver, arquivar issue | org | department | team | org |
| `execution.meeting.read` | Ver reuniões e atas | org | department | team | org |
| `execution.meeting.manage` | Configurar séries, iniciar e encerrar reuniões | org | department | — | org |
| `execution.task.read` | Ver tarefas | org | department | team | org |
| `execution.task.create` | Criar tarefa e atribuir a alguém do escopo | org | department | team | org |
| `execution.task.update` | Editar, concluir, cancelar tarefa | org | department | own | own |

**Regras de leitura da matriz.**

- Em recursos de execução, `team` significa “registros cuja `team_id` é uma equipe da qual sou membro”, e `own` significa “sou o responsável ou o criador”. Registros sem `team_id` (nível empresa) só são vistos por escopo `department` ou `org`. Exceção: o responsável sempre vê o próprio registro.
- Plano Estratégico, objetivos e prioridades são visíveis a toda a empresa. A transparência das prioridades faz parte do método. Objetivos do tipo `development` são a exceção: seguem as regras de dados sensíveis da E5 e ficam fora da E2.
- O facilitador designado de uma série de reuniões pode conduzi-la mesmo sem `execution.meeting.manage` (RN-EXE-040).
- O consultor externo pode conduzir reuniões e registrar issues e tarefas, porque esse é o papel da Hype nos clientes de consultoria. Ele não tem nenhuma permissão `admin.*` nem `people.*`.

### 1.3 Formato no repositório

```yaml
# docs/05-security/permission-matrix.yaml
version: 1
scopes: [own, team, department, reports, org]
permissions:
  execution.priority.update:
    description: Atualizar status, marcos e progresso de prioridade trimestral
    allowed_scopes: [own, team, department, org]
    sensitive: false
    requires_aal2: false
    scope_columns: { own: [owner_user_id, created_by], team: team_id, department: department_id }
roles:
  org_admin:           { execution.priority.update: org,        ... }
  manager:             { execution.priority.update: department, ... }
  member:              { execution.priority.update: own,        ... }
  external_consultant: { ... }
```

Um script gera, a partir desse arquivo, o seed de `permissions`, os papéis-modelo, os tipos TypeScript de `authorize()` e os testes pgTAP: um positivo e um negativo por célula preenchida, e um negativo por célula vazia.
