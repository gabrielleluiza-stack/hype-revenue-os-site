import "server-only";

import type { AuthzContext } from "@/core/authorization";

import { addTeamMember, createDepartment, createTeam, endTeamMembership } from "./commands/structure";
import { assignMemberRole } from "./commands/roles";
import { createPerson, updatePerson } from "./commands/people";
import { run } from "./commands/shared";
import { getOrgStore } from "./infra";
import { getPerson, listDirectory, personFormOptions } from "./queries/directory";
import { listAudit, listMembers, listRoles } from "./queries/roles";
import { listStructure } from "./queries/structure";
import type { OrgTables } from "./types";

export * from "./types";
export { ORG_EVENTS } from "./events";

/** Leituras do domínio org (pessoas, departamentos, equipes, papéis). */
export const orgQueries = {
  directory: (ctx: AuthzContext) => listDirectory(getOrgStore().read(), ctx),
  person: (ctx: AuthzContext, personId: string) => getPerson(getOrgStore().read(), ctx, personId),
  personFormOptions: (ctx: AuthzContext) => personFormOptions(getOrgStore().read(), ctx),
  structure: (ctx: AuthzContext) => listStructure(getOrgStore().read(), ctx),
  roles: (ctx: AuthzContext) => listRoles(getOrgStore().read(), ctx),
  members: (ctx: AuthzContext) => listMembers(getOrgStore().read(), ctx),
  audit: (ctx: AuthzContext) => listAudit(getOrgStore().read(), ctx),
};

type Command = (tx: OrgTables, ctx: AuthzContext, input: unknown) => { id: string };
const bind = (command: Command) => (ctx: AuthzContext, input: unknown) =>
  run(() => getOrgStore().transaction((tx) => command(tx, ctx, input)));

/** Comandos do domínio org: validam, autorizam, gravam a mudança com auditoria e evento. */
export const orgCommands = {
  createPerson: bind(createPerson),
  updatePerson: bind(updatePerson),
  createDepartment: bind(createDepartment),
  createTeam: bind(createTeam),
  addTeamMember: bind(addTeamMember),
  endTeamMembership: bind(endTeamMembership),
  assignMemberRole: bind(assignMemberRole),
};
