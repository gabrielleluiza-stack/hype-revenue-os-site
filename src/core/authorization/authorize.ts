import { PERMISSIONS, SCOPES } from "./matrix.generated";

/**
 * Autorização (ADR-005). Deny by default: sem a permissão, nada é permitido.
 * A matriz vem do YAML via matrix.generated.ts; este arquivo só aplica as regras.
 * No Supabase, a mesma decisão será repetida no banco pelas políticas de RLS.
 */
export type PermissionKey = keyof typeof PERMISSIONS;
export type Scope = (typeof SCOPES)[number];

/**
 * Nível de garantia da sessão. `demo` só existe no modo demonstração (D-12):
 * não há MFA, e a interface avisa que em produção as permissões admin.* exigirão aal2.
 */
export type Assurance = "aal1" | "aal2" | "demo";

export type AuthzContext = {
  organizationId: string;
  userId: string;
  memberType: "internal" | "external_consultant";
  assurance: Assurance;
  /** Permissão -> escopos concedidos pelos papéis do membro (a união de todos os papéis). */
  grants: ReadonlyMap<PermissionKey, ReadonlySet<Scope>>;
  /** org_people.id do próprio usuário nesta organização, se houver. */
  personId: string | null;
  /** Equipes vigentes de que a pessoa participa. */
  teamIds: ReadonlySet<string>;
  /** Departamentos alcançados no escopo `department` (com subárvore). */
  departmentIds: ReadonlySet<string>;
  /** Equipes dentro desses departamentos. */
  departmentTeamIds: ReadonlySet<string>;
  /** Pessoas da linha de gestão (diretas e indiretas). */
  reportPersonIds: ReadonlySet<string>;
};

/** O registro que se quer ler ou alterar, descrito pelas colunas que os escopos comparam. */
export type ResourceRef = {
  /** Usuários "donos" (responsável, criador, o próprio user_id). Escopo `own`. */
  ownerUserIds?: (string | null | undefined)[];
  /** Pessoa a que o registro se refere. Escopo `own` (se for a própria) e `reports`. */
  personId?: string | null;
  teamId?: string | null;
  departmentId?: string | null;
};

export function isKnownPermission(key: string): key is PermissionKey {
  return Object.hasOwn(PERMISSIONS, key);
}

function assuranceAllows(ctx: AuthzContext, permission: PermissionKey): boolean {
  if (!PERMISSIONS[permission].requiresAal2) return true;
  return ctx.assurance === "aal2" || ctx.assurance === "demo";
}

function hardLimits(ctx: AuthzContext, permission: PermissionKey): boolean {
  // ADR-005: consultor externo nunca recebe admin.* nem people.*, mesmo que um papel editado tente conceder.
  if (ctx.memberType === "external_consultant" && /^(admin|people)\./.test(permission)) return false;
  return true;
}

/** Escopos efetivos de uma permissão para este membro (vazio = sem permissão). */
export function scopesFor(ctx: AuthzContext, permission: PermissionKey): Scope[] {
  if (!hardLimits(ctx, permission) || !assuranceAllows(ctx, permission)) return [];
  const granted = ctx.grants.get(permission);
  if (!granted) return [];
  const allowed: readonly string[] = PERMISSIONS[permission].allowedScopes;
  return [...granted].filter((s) => allowed.includes(s));
}

/** Tem a permissão em algum escopo? Use para mostrar ou esconder ações. */
export function can(ctx: AuthzContext, permission: PermissionKey): boolean {
  return scopesFor(ctx, permission).length > 0;
}

function matchesScope(ctx: AuthzContext, scope: Scope, r: ResourceRef): boolean {
  switch (scope) {
    case "org":
      return true;
    case "own":
      return (
        (r.ownerUserIds ?? []).some((u) => u != null && u === ctx.userId) ||
        (r.personId != null && r.personId === ctx.personId)
      );
    case "team":
      return r.teamId != null && ctx.teamIds.has(r.teamId);
    case "department":
      return (
        (r.departmentId != null && ctx.departmentIds.has(r.departmentId)) ||
        (r.teamId != null && ctx.departmentTeamIds.has(r.teamId))
      );
    case "reports":
      return r.personId != null && ctx.reportPersonIds.has(r.personId);
  }
}

/**
 * Pode agir sobre este registro? Verdadeiro se algum escopo concedido o alcança.
 * Em leituras, o responsável sempre alcança o próprio registro quando tem a permissão em qualquer
 * escopo (permission-matrix.md, regras de leitura).
 */
export function authorize(ctx: AuthzContext, permission: PermissionKey, resource: ResourceRef = {}): boolean {
  const scopes = scopesFor(ctx, permission);
  if (scopes.length === 0) return false;
  if (scopes.some((s) => matchesScope(ctx, s, resource))) return true;
  return permission.endsWith(".read") && matchesScope(ctx, "own", resource);
}

/** Erro de permissão de um comando. A rota de leitura usa notFound() em vez dele (ADR-004). */
export class AuthorizationError extends Error {
  constructor(public readonly permission: PermissionKey) {
    super(`Sem permissão: ${permission}`);
    this.name = "AuthorizationError";
  }
}

export function assertAuthorized(ctx: AuthzContext, permission: PermissionKey, resource?: ResourceRef): void {
  if (!authorize(ctx, permission, resource)) throw new AuthorizationError(permission);
}
