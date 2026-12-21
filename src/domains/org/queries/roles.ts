import { activeMembership, can, type AuthzContext } from "@/core/authorization";

import type { MemberView, OrgTables, RoleView } from "../types";

/** Papéis da organização e suas permissões. Leitura para membros ativos (dicionário, Grupo C). */
export function listRoles(db: Readonly<OrgTables>, ctx: AuthzContext): RoleView[] {
  const org = ctx.organizationId;
  return db.roles
    .filter((r) => r.organization_id === org && !r.archived_at)
    .map((r) => ({
      id: r.id,
      key: r.key,
      name: r.name,
      description: r.description,
      isSystem: r.is_system,
      permissions: Object.fromEntries(
        db.role_permissions
          .filter((rp) => rp.organization_id === org && rp.role_id === r.id)
          .map((rp) => [rp.permission_key, rp.scope]),
      ),
    }));
}

/**
 * Membros (acesso) e seus papéis. Membros ativos veem os outros membros da organização.
 * E-mail de login só para quem administra membros ou papéis.
 */
export function listMembers(db: Readonly<OrgTables>, ctx: AuthzContext, now = new Date()): MemberView[] {
  const org = ctx.organizationId;
  const showEmail = can(ctx, "admin.members.manage") || can(ctx, "admin.roles.manage");
  return db.organization_members
    .filter((m) => m.organization_id === org && m.status !== "removed")
    .map((m) => {
      const profile = db.profiles.find((p) => p.id === m.user_id);
      return {
        userId: m.user_id,
        fullName: profile?.full_name ?? "Usuário",
        email: showEmail ? (profile?.email ?? "") : "",
        memberType: m.member_type,
        status: activeMembership(db, org, m.user_id, now) ? "active" : m.status === "active" ? "expired" : m.status,
        expiresAt: m.expires_at,
        roleIds: db.member_roles.filter((mr) => mr.organization_id === org && mr.user_id === m.user_id).map((mr) => mr.role_id),
        isMe: m.user_id === ctx.userId,
      };
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR"));
}

/** Registro de alterações. Só com admin.audit.read. */
export function listAudit(db: Readonly<OrgTables>, ctx: AuthzContext, limit = 50) {
  if (!can(ctx, "admin.audit.read")) return null;
  const names = new Map(db.profiles.map((p) => [p.id, p.full_name]));
  return db.audit_log
    .filter((a) => a.organization_id === ctx.organizationId)
    .slice(-limit)
    .reverse()
    .map((a) => ({ ...a, actorName: a.actor_user_id ? (names.get(a.actor_user_id) ?? "Usuário removido") : "Sistema" }));
}
