// Arquivo gerado por scripts/gen-permissions.mjs a partir de docs/05-security/permission-matrix.yaml.
// Não edite à mão: altere o YAML e rode `npm run gen:permissions`.

export const SCOPES = [
  "own",
  "team",
  "department",
  "reports",
  "org"
] as const;

export const PERMISSIONS = {
  "admin.organization.update": {
    "description": "Editar nome, fuso, semana, ano fiscal",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "admin.members.manage": {
    "description": "Convidar, suspender, remover membros",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "admin.roles.manage": {
    "description": "Criar e editar papéis; atribuir papéis",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "admin.audit.read": {
    "description": "Ler a auditoria",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "admin.access_grants.manage": {
    "description": "Aprovar e revogar acesso do suporte",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "admin.data.export": {
    "description": "Exportar todos os dados da organização",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": true
  },
  "org.structure.manage": {
    "description": "Departamentos, equipes, cargos, vínculos de equipe",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "people.person.read": {
    "description": "Dados completos de pessoas (e-mail, datas)",
    "allowedScopes": [
      "own",
      "reports",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "people.person.manage": {
    "description": "Criar e editar pessoas, gestor, departamento",
    "allowedScopes": [
      "own",
      "reports",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.cycle.manage": {
    "description": "Criar, abrir e encerrar ciclos trimestrais",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.plan.read": {
    "description": "Ler o Plano Estratégico",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.plan.manage": {
    "description": "Editar e publicar o Plano Estratégico",
    "allowedScopes": [
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.definition.manage": {
    "description": "Criar e editar definições de métricas",
    "allowedScopes": [
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.target.manage": {
    "description": "Definir metas numéricas por período",
    "allowedScopes": [
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.value.read": {
    "description": "Ler valores e histórico",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.value.enter": {
    "description": "Lançar e corrigir valores manuais",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.scorecard.read": {
    "description": "Ver painéis semanais",
    "allowedScopes": [
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "metrics.scorecard.manage": {
    "description": "Montar painéis e escolher donos de linha",
    "allowedScopes": [
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.goal.read": {
    "description": "Ver objetivos",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.goal.manage": {
    "description": "Criar e editar objetivos",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.priority.read": {
    "description": "Ver prioridades trimestrais",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.priority.create": {
    "description": "Criar prioridades e definir responsável",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.priority.update": {
    "description": "Atualizar status, marcos e progresso",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.priority.close": {
    "description": "Encerrar como concluída ou não concluída",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.issue.read": {
    "description": "Ver issues",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.issue.create": {
    "description": "Registrar issue",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.issue.resolve": {
    "description": "Priorizar, resolver, arquivar issue",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.meeting.read": {
    "description": "Ver reuniões e atas",
    "allowedScopes": [
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.meeting.manage": {
    "description": "Configurar séries, iniciar e encerrar reuniões",
    "allowedScopes": [
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.task.read": {
    "description": "Ver tarefas",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.task.create": {
    "description": "Criar tarefa e atribuir a alguém do escopo",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  },
  "execution.task.update": {
    "description": "Editar, concluir, cancelar tarefa",
    "allowedScopes": [
      "own",
      "team",
      "department",
      "org"
    ],
    "sensitive": false,
    "requiresAal2": false
  }
} as const;

export const ROLE_TEMPLATES = {
  "org_admin": {
    "memberType": "internal",
    "permissions": {
      "admin.organization.update": "org",
      "admin.members.manage": "org",
      "admin.roles.manage": "org",
      "admin.audit.read": "org",
      "admin.access_grants.manage": "org",
      "admin.data.export": "org",
      "org.structure.manage": "org",
      "people.person.read": "org",
      "people.person.manage": "org",
      "execution.cycle.manage": "org",
      "execution.plan.read": "org",
      "execution.plan.manage": "org",
      "metrics.definition.manage": "org",
      "metrics.target.manage": "org",
      "metrics.value.read": "org",
      "metrics.value.enter": "org",
      "metrics.scorecard.read": "org",
      "metrics.scorecard.manage": "org",
      "execution.goal.read": "org",
      "execution.goal.manage": "org",
      "execution.priority.read": "org",
      "execution.priority.create": "org",
      "execution.priority.update": "org",
      "execution.priority.close": "org",
      "execution.issue.read": "org",
      "execution.issue.create": "org",
      "execution.issue.resolve": "org",
      "execution.meeting.read": "org",
      "execution.meeting.manage": "org",
      "execution.task.read": "org",
      "execution.task.create": "org",
      "execution.task.update": "org"
    }
  },
  "manager": {
    "memberType": "internal",
    "permissions": {
      "people.person.read": "reports",
      "execution.plan.read": "org",
      "metrics.definition.manage": "department",
      "metrics.target.manage": "department",
      "metrics.value.read": "department",
      "metrics.value.enter": "department",
      "metrics.scorecard.read": "department",
      "metrics.scorecard.manage": "department",
      "execution.goal.read": "org",
      "execution.goal.manage": "department",
      "execution.priority.read": "org",
      "execution.priority.create": "department",
      "execution.priority.update": "department",
      "execution.priority.close": "department",
      "execution.issue.read": "department",
      "execution.issue.create": "department",
      "execution.issue.resolve": "department",
      "execution.meeting.read": "department",
      "execution.meeting.manage": "department",
      "execution.task.read": "department",
      "execution.task.create": "department",
      "execution.task.update": "department"
    }
  },
  "member": {
    "memberType": "internal",
    "permissions": {
      "people.person.read": "own",
      "execution.plan.read": "org",
      "metrics.value.read": "team",
      "metrics.value.enter": "own",
      "metrics.scorecard.read": "team",
      "execution.goal.read": "org",
      "execution.goal.manage": "own",
      "execution.priority.read": "org",
      "execution.priority.update": "own",
      "execution.issue.read": "team",
      "execution.issue.create": "team",
      "execution.issue.resolve": "team",
      "execution.meeting.read": "team",
      "execution.task.read": "team",
      "execution.task.create": "team",
      "execution.task.update": "own"
    }
  },
  "external_consultant": {
    "memberType": "external_consultant",
    "permissions": {
      "execution.plan.read": "org",
      "metrics.value.read": "org",
      "metrics.scorecard.read": "org",
      "execution.goal.read": "org",
      "execution.priority.read": "org",
      "execution.issue.read": "org",
      "execution.issue.create": "org",
      "execution.issue.resolve": "org",
      "execution.meeting.read": "org",
      "execution.meeting.manage": "org",
      "execution.task.read": "org",
      "execution.task.create": "org",
      "execution.task.update": "own"
    }
  }
} as const;
