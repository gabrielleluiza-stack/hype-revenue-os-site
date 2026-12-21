/** Eventos do domínio org (dominio.entidade.verbo_passado). */
export const ORG_EVENTS = {
  personCreated: "org.person.created",
  personUpdated: "org.person.updated",
  departmentCreated: "org.department.created",
  teamCreated: "org.team.created",
  teamMembershipStarted: "org.team_membership.started",
  teamMembershipEnded: "org.team_membership.ended",
  memberRolesChanged: "org.member_roles.changed",
} as const;
