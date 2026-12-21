import type { DemoDatabase } from "@/demo/schema";

import type { Assurance, AuthzContext, PermissionKey, Scope } from "./authorize";
import { isKnownPermission } from "./authorize";

/** Tabelas da Fundação de que o cálculo de escopo precisa (mesmos nomes do dicionário). */
export type FoundationSnapshot = Pick<
  DemoDatabase,
  "organization_members" | "member_roles" | "role_permissions" | "roles" | "org_people" | "team_memberships" | "teams" | "departments"
>;

/** Membro ativo e dentro da validade (consultor externo expira; ADR-005). */
export function activeMembership(db: Pick<FoundationSnapshot, "organization_members">, organizationId: string, userId: string, now = new Date()) {
  const m = db.organization_members.find((x) => x.organization_id === organizationId && x.user_id === userId);
  if (!m || m.status !== "active") return null;
  if (m.expires_at && new Date(m.expires_at) <= now) return null;
  return m;
}

/**
 * Monta o contexto de autorização, equivalente ao que authz_scope_users/authz_scope_units
 * pré-calculam no banco. Devolve null se o usuário não é membro ativo (a rota responde 404).
 *
 * Escopo `department` (D-14): o departamento da própria pessoa e os que ela chefia
 * (head_person_id), cada um com a subárvore.
 */
export function buildAuthzContext(
  db: FoundationSnapshot,
  organizationId: string,
  userId: string,
  assurance: Assurance,
  now = new Date(),
): AuthzContext | null {
  const membership = activeMembership(db, organizationId, userId, now);
  if (!membership) return null;

  const roleIds = new Set(
    db.member_roles
      .filter((mr) => mr.organization_id === organizationId && mr.user_id === userId)
      .map((mr) => mr.role_id)
      .filter((id) => db.roles.some((r) => r.id === id && r.organization_id === organizationId && !r.archived_at)),
  );
  const grants = new Map<PermissionKey, Set<Scope>>();
  for (const rp of db.role_permissions) {
    if (rp.organization_id !== organizationId || !roleIds.has(rp.role_id) || !isKnownPermission(rp.permission_key)) continue;
    const set = grants.get(rp.permission_key) ?? new Set<Scope>();
    set.add(rp.scope as Scope);
    grants.set(rp.permission_key, set);
  }

  const people = db.org_people.filter((p) => p.organization_id === organizationId && !p.archived_at);
  const person = people.find((p) => p.user_id === userId) ?? null;

  const teamIds = new Set(
    person
      ? db.team_memberships
          .filter((tm) => tm.organization_id === organizationId && tm.person_id === person.id && !tm.ended_on)
          .map((tm) => tm.team_id)
      : [],
  );

  const departments = db.departments.filter((d) => d.organization_id === organizationId && !d.archived_at);
  const roots = new Set<string>();
  if (person?.department_id) roots.add(person.department_id);
  if (person) for (const d of departments) if (d.head_person_id === person.id) roots.add(d.id);
  const departmentIds = new Set<string>();
  const stack = [...roots];
  while (stack.length) {
    const id = stack.pop()!;
    if (departmentIds.has(id)) continue;
    departmentIds.add(id);
    for (const d of departments) if (d.parent_id === id) stack.push(d.id);
  }
  const departmentTeamIds = new Set(
    db.teams.filter((t) => t.organization_id === organizationId && departmentIds.has(t.department_id)).map((t) => t.id),
  );

  const reportPersonIds = new Set<string>();
  if (person) {
    const queue = [person.id];
    while (queue.length) {
      const managerId = queue.shift()!;
      for (const p of people)
        if (p.manager_person_id === managerId && !reportPersonIds.has(p.id) && p.id !== person.id) {
          reportPersonIds.add(p.id);
          queue.push(p.id);
        }
    }
  }

  return {
    organizationId,
    userId,
    memberType: membership.member_type,
    assurance,
    grants,
    personId: person?.id ?? null,
    teamIds,
    departmentIds,
    departmentTeamIds,
    reportPersonIds,
  };
}
