import { z } from "zod";

import { scopesFor, type AuthzContext, type PermissionKey, type Scope } from "@/core/authorization";

import { ORG_EVENTS } from "../events";
import type { OrgTables } from "../types";
import { DomainError, parseInput, record, requirePermission } from "./shared";

export const assignRoleSchema = z.object({ user_id: z.uuid(), role_id: z.uuid("Escolha um papel.") });

const SCOPE_RANK: Record<Scope, number> = { own: 0, team: 1, reports: 1, department: 2, org: 3 };

/**
 * Troca o papel de um membro (um papel por membro na interface, D-15).
 * Regras do dicionário (Grupo A e C):
 * - sempre resta ao menos um membro ativo com org_admin;
 * - ninguém concede a si mesmo um papel com permissões que não possui;
 * - consultor externo nunca recebe admin.* nem people.* (ADR-005).
 */
export function assignMemberRole(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "admin.roles.manage");
  const v = parseInput(assignRoleSchema, input);
  const org = ctx.organizationId;

  const member = tx.organization_members.find((m) => m.organization_id === org && m.user_id === v.user_id && m.status !== "removed");
  if (!member) throw new DomainError("Membro não encontrado.");
  const role = tx.roles.find((r) => r.id === v.role_id && r.organization_id === org && !r.archived_at);
  if (!role) throw new DomainError("Confira os campos destacados.", { role_id: "Papel não encontrado." });

  const rolePermissions = tx.role_permissions.filter((rp) => rp.organization_id === org && rp.role_id === role.id);

  if (member.member_type === "external_consultant" && rolePermissions.some((rp) => /^(admin|people)\./.test(rp.permission_key)))
    throw new DomainError("Consultor externo não pode receber papel com permissões de administração ou de pessoas.");

  if (v.user_id === ctx.userId) {
    const exceeds = rolePermissions.some((rp) => {
      const mine = scopesFor(ctx, rp.permission_key as PermissionKey);
      return !mine.some((s) => SCOPE_RANK[s] >= SCOPE_RANK[rp.scope as Scope]);
    });
    if (exceeds) throw new DomainError("Você não pode conceder a si mesmo permissões que não possui.");
  }

  const adminRoleIds = new Set(tx.roles.filter((r) => r.organization_id === org && r.key === "org_admin").map((r) => r.id));
  const adminsAfter = tx.organization_members.filter(
    (m) =>
      m.organization_id === org &&
      m.status === "active" &&
      (m.user_id === v.user_id
        ? adminRoleIds.has(role.id)
        : tx.member_roles.some((mr) => mr.organization_id === org && mr.user_id === m.user_id && adminRoleIds.has(mr.role_id))),
  );
  if (adminsAfter.length === 0) throw new DomainError("A organização precisa de ao menos uma pessoa na Administração.");

  const before = tx.member_roles.filter((mr) => mr.organization_id === org && mr.user_id === v.user_id);
  if (before.length === 1 && before[0].role_id === role.id) return { id: v.user_id };

  tx.member_roles = tx.member_roles.filter((mr) => !(mr.organization_id === org && mr.user_id === v.user_id));
  tx.member_roles.push({
    organization_id: org,
    user_id: v.user_id,
    role_id: role.id,
    granted_by: ctx.userId,
    granted_at: now.toISOString(),
  });
  record(
    tx,
    ctx,
    {
      action: "update",
      table: "member_roles",
      id: v.user_id,
      before: { role_ids: before.map((mr) => mr.role_id) },
      after: { role_ids: [role.id] },
      event: ORG_EVENTS.memberRolesChanged,
      aggregate: "organization_members",
      payload: { user_id: v.user_id, role_ids: [role.id] },
    },
    now,
  );
  return { id: v.user_id };
}
