import type { AuthzContext } from "@/core/authorization";

import type { DepartmentView, OrgTables } from "../types";

/** Departamentos em árvore (pai antes dos filhos), com equipes e pessoas. Leitura para membros ativos. */
export function listStructure(db: Readonly<OrgTables>, ctx: AuthzContext): DepartmentView[] {
  const org = ctx.organizationId;
  const people = db.org_people.filter((p) => p.organization_id === org && !p.archived_at);
  const name = (id: string | null) => (id ? (people.find((p) => p.id === id)?.full_name ?? null) : null);
  const departments = db.departments
    .filter((d) => d.organization_id === org && !d.archived_at)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const teams = db.teams.filter((t) => t.organization_id === org && !t.archived_at);

  const result: DepartmentView[] = [];
  const visit = (parentId: string | null, depth: number) => {
    for (const d of departments.filter((x) => x.parent_id === parentId)) {
      result.push({
        id: d.id,
        name: d.name,
        parentId: d.parent_id,
        depth,
        headName: name(d.head_person_id),
        peopleCount: people.filter((p) => p.department_id === d.id && p.employment_status !== "terminated").length,
        teams: teams
          .filter((t) => t.department_id === d.id)
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
          .map((t) => ({
            id: t.id,
            name: t.name,
            leadName: name(t.lead_person_id),
            members: db.team_memberships
              .filter((tm) => tm.organization_id === org && tm.team_id === t.id && !tm.ended_on)
              .map((tm) => ({
                membershipId: tm.id,
                personId: tm.person_id,
                fullName: name(tm.person_id) ?? "Pessoa removida",
                lead: tm.role_in_team === "lead",
              }))
              .sort((a, b) => Number(b.lead) - Number(a.lead) || a.fullName.localeCompare(b.fullName, "pt-BR")),
          })),
      });
      visit(d.id, depth + 1);
    }
  };
  visit(null, 0);
  return result;
}
