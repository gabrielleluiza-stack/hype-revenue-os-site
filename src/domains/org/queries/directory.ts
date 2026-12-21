import { authorize, can, type AuthzContext } from "@/core/authorization";

import type { DirectoryEntry, OrgTables, PersonDetails } from "../types";

function directoryEntries(db: Readonly<OrgTables>, ctx: AuthzContext): DirectoryEntry[] {
  const org = ctx.organizationId;
  const people = db.org_people.filter((p) => p.organization_id === org && !p.archived_at);
  const names = new Map(people.map((p) => [p.id, p.full_name]));
  const departments = new Map(db.departments.filter((d) => d.organization_id === org).map((d) => [d.id, d.name]));
  const jobs = new Map(db.job_positions.filter((j) => j.organization_id === org).map((j) => [j.id, j.name]));
  const teams = new Map(db.teams.filter((t) => t.organization_id === org && !t.archived_at).map((t) => [t.id, t.name]));

  return people
    .map((p) => ({
      id: p.id,
      fullName: p.full_name,
      jobTitle: p.job_position_id ? (jobs.get(p.job_position_id) ?? null) : null,
      departmentId: p.department_id,
      departmentName: p.department_id ? (departments.get(p.department_id) ?? null) : null,
      managerId: p.manager_person_id,
      managerName: p.manager_person_id ? (names.get(p.manager_person_id) ?? null) : null,
      employmentStatus: p.employment_status,
      teams: db.team_memberships
        .filter((tm) => tm.organization_id === org && tm.person_id === p.id && !tm.ended_on && teams.has(tm.team_id))
        .map((tm) => ({ id: tm.team_id, name: teams.get(tm.team_id)!, lead: tm.role_in_team === "lead" })),
      hasUser: p.user_id !== null,
      isMe: p.id === ctx.personId,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR"));
}

/**
 * Diretório de pessoas (org_people_directory): nome, cargo, departamento, gestor e status,
 * visível a todo membro ativo, sem permissão (permission-matrix.md).
 */
export function listDirectory(db: Readonly<OrgTables>, ctx: AuthzContext): DirectoryEntry[] {
  return directoryEntries(db, ctx);
}

function personRef(db: Readonly<OrgTables>, personId: string) {
  const p = db.org_people.find((x) => x.id === personId)!;
  return { ownerUserIds: [p.user_id], personId: p.id };
}

/** Pode ver e-mail e datas desta pessoa? people.person.read no escopo (own, reports ou org). */
export function canReadPersonDetails(db: Readonly<OrgTables>, ctx: AuthzContext, personId: string): boolean {
  return authorize(ctx, "people.person.read", personRef(db, personId));
}

export function canManagePerson(db: Readonly<OrgTables>, ctx: AuthzContext, personId: string): boolean {
  return authorize(ctx, "people.person.manage", personRef(db, personId));
}

/**
 * Uma pessoa da organização ativa. null se não existe nesta organização (a rota responde 404).
 * Os dados completos só vêm quando a permissão alcança a pessoa; senão, só o diretório.
 */
export function getPerson(
  db: Readonly<OrgTables>,
  ctx: AuthzContext,
  personId: string,
): { entry: DirectoryEntry; details: PersonDetails | null; canManage: boolean } | null {
  const entry = directoryEntries(db, ctx).find((e) => e.id === personId);
  if (!entry) return null;
  const row = db.org_people.find((p) => p.id === personId)!;
  const details = canReadPersonDetails(db, ctx, personId)
    ? {
        ...entry,
        workEmail: row.work_email,
        startedOn: row.started_on,
        endedOn: row.ended_on,
        jobPositionId: row.job_position_id,
      }
    : null;
  return { entry, details, canManage: canManagePerson(db, ctx, personId) };
}

/** Opções para os formulários de pessoa. Só para quem pode gerenciar pessoas. */
export function personFormOptions(db: Readonly<OrgTables>, ctx: AuthzContext) {
  if (!can(ctx, "people.person.manage")) return null;
  const org = ctx.organizationId;
  const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, "pt-BR");
  return {
    departments: db.departments
      .filter((d) => d.organization_id === org && !d.archived_at)
      .map((d) => ({ id: d.id, name: d.name }))
      .sort(byName),
    jobPositions: db.job_positions
      .filter((j) => j.organization_id === org && !j.archived_at)
      .map((j) => ({ id: j.id, name: j.name }))
      .sort(byName),
    managers: db.org_people
      .filter((p) => p.organization_id === org && !p.archived_at && p.employment_status !== "terminated")
      .map((p) => ({ id: p.id, name: p.full_name }))
      .sort(byName),
  };
}
