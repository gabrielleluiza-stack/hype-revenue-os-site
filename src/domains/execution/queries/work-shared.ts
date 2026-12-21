import { authorize, type AuthzContext, type PermissionKey, type ResourceRef } from "@/core/authorization";
import type { IssueRow, TaskRow } from "@/demo/schema";

import type { ExecutionTables } from "../types";

type Db = Readonly<ExecutionTables>;

export const issueRef = (i: Pick<IssueRow, "raised_by" | "owner_user_id" | "team_id">): ResourceRef => ({
  ownerUserIds: [i.raised_by, i.owner_user_id],
  teamId: i.team_id,
});

export const taskRef = (t: Pick<TaskRow, "assignee_user_id" | "created_by" | "team_id">): ResourceRef => ({
  ownerUserIds: [t.assignee_user_id, t.created_by],
  teamId: t.team_id,
});

/**
 * Uma pessoa (pelo usuário) descrita para o escopo: ela mesma (`own`), cada equipe vigente (`team`) e o departamento.
 * RN-EXE-050: o responsável precisa estar no escopo de criação de quem cria.
 */
export function userRefs(db: Db, organizationId: string, userId: string): ResourceRef[] {
  const self: ResourceRef = { ownerUserIds: [userId] };
  const p = db.org_people.find((x) => x.organization_id === organizationId && x.user_id === userId && x.archived_at === null);
  if (!p) return [self];
  const teams = db.team_memberships.filter((m) => m.person_id === p.id && m.ended_on === null).map((m) => m.team_id);
  return [self, { personId: p.id, departmentId: p.department_id }, ...teams.map((teamId) => ({ personId: p.id, teamId }))];
}

export function userInScope(db: Db, ctx: AuthzContext, permission: PermissionKey, userId: string): boolean {
  return userRefs(db, ctx.organizationId, userId).some((r) => authorize(ctx, permission, r));
}

/** Membros ativos da organização (para escolher responsável ou dono). */
export function activeMembers(db: Db, organizationId: string, now: Date) {
  return db.organization_members
    .filter((m) => m.organization_id === organizationId && m.status === "active" && (!m.expires_at || new Date(m.expires_at) > now))
    .map((m) => ({ value: m.user_id, label: db.profiles.find((p) => p.id === m.user_id)?.full_name ?? "Pessoa removida" }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

export function teamName(db: Db, teamId: string | null): string | null {
  return teamId ? (db.teams.find((t) => t.id === teamId)?.name ?? "Equipe removida") : null;
}
