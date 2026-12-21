import type { Metadata } from "next";
import Link from "next/link";
import { Network, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { can } from "@/core/authorization";
import { requireOrgContext } from "@/core/tenant/context";
import { orgQueries } from "@/domains/org";

import { addTeamMemberAction, createDepartmentAction, createTeamAction, endTeamMembershipAction } from "../actions";
import { AddMemberForm, CreateDepartmentForm, CreateTeamForm, EndMembershipButton } from "../_components/structure-forms";

export const metadata: Metadata = { title: "Departamentos e equipes" };

export default async function EstruturaPage({ params }: PageProps<"/app/[org]/configuracoes/estrutura">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const departments = orgQueries.structure(authz);
  const manage = can(authz, "org.structure.manage");
  const people = manage
    ? orgQueries
        .directory(authz)
        .filter((p) => p.employmentStatus !== "terminated")
        .map((p) => ({ id: p.id, name: p.fullName }))
    : [];
  const options = departments.map((d) => ({ id: d.id, name: `${"· ".repeat(d.depth)}${d.name}` }));

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <section aria-labelledby="titulo-estrutura" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-estrutura" className="text-xl font-bold">
            Departamentos e equipes
          </h2>
          <p className="text-sm text-muted-foreground">
            Departamentos formam uma árvore. Equipes ficam dentro de um departamento e definem o escopo “equipe” das
            permissões.
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {departments.map((d) => (
            <li key={d.id} style={{ marginLeft: `${Math.min(d.depth, 3) * 1}rem` }} className="flex flex-col gap-3 rounded-2xl border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Network className="size-5" aria-hidden />
                <h3 className="font-bold">{d.name}</h3>
                <Badge variant="outline">{d.peopleCount} {d.peopleCount === 1 ? "pessoa" : "pessoas"}</Badge>
                {d.headName && <span className="text-sm text-muted-foreground">Responsável: {d.headName}</span>}
              </div>
              {d.teams.map((t) => (
                <div key={t.id} className="flex flex-col gap-3 rounded-xl bg-secondary p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Users className="size-4" aria-hidden />
                    <h4 className="font-semibold">{t.name}</h4>
                    {t.leadName && <span className="text-sm text-muted-foreground">Líder: {t.leadName}</span>}
                  </div>
                  {t.members.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {t.members.map((m) => (
                        <li key={m.membershipId} className="inline-flex items-center gap-1 rounded-full border bg-background py-0.5 pl-3 pr-1 text-sm">
                          <Link href={`/app/${org}/configuracoes/pessoas/${m.personId}`} className="hover:underline">
                            {m.fullName}
                            {m.lead && " (líder)"}
                          </Link>
                          {manage ? (
                            <EndMembershipButton
                              action={endTeamMembershipAction.bind(null, org)}
                              membershipId={m.membershipId}
                              personName={m.fullName}
                              teamName={t.name}
                            />
                          ) : (
                            <span className="w-2" />
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sem pessoas nesta equipe.</p>
                  )}
                  {manage && (
                    <AddMemberForm
                      action={addTeamMemberAction.bind(null, org)}
                      teamId={t.id}
                      teamName={t.name}
                      people={people.filter((p) => !t.members.some((m) => m.personId === p.id))}
                    />
                  )}
                </div>
              ))}
            </li>
          ))}
        </ul>
      </section>
      <aside className="flex flex-col gap-4">
        {manage ? (
          <>
            <CreateDepartmentForm action={createDepartmentAction.bind(null, org)} departments={options} />
            <CreateTeamForm action={createTeamAction.bind(null, org)} departments={options} />
          </>
        ) : (
          <p className="rounded-2xl border p-5 text-sm text-muted-foreground">
            Só quem tem a permissão de gerenciar a estrutura (papel Administração) cria departamentos e equipes.
          </p>
        )}
      </aside>
    </div>
  );
}
