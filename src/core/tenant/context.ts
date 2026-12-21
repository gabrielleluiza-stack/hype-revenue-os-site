import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";

import { buildAuthzContext, type AuthzContext } from "@/core/authorization";
import { getSessionUser, type SessionUser } from "@/core/identity/session";
import { readDemoDb } from "@/demo/store";

import { listOrganizationsFor, resolveActiveOrganization, type Organization } from "./organizations";

export type OrgContext = {
  user: SessionUser;
  organization: Organization;
  organizations: Organization[];
  authz: AuthzContext;
  /** Nomes dos papéis do membro nesta organização, para exibir. */
  roleNames: string[];
  /** Cargo da pessoa vinculada ao usuário nesta organização, se houver. */
  jobTitle: string | null;
};

/**
 * Contexto da organização ativa para uma requisição: sessão, organização da URL conferida
 * contra os vínculos (404 se não for membro, ADR-004) e contexto de autorização (ADR-005).
 * Memorizado por requisição com React cache.
 */
export const requireOrgContext = cache(async (slug: string): Promise<OrgContext> => {
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?next=/app/${encodeURIComponent(slug)}`);

  const db = readDemoDb();
  const organization = resolveActiveOrganization(db, user.id, slug);
  if (!organization) notFound();
  const authz = buildAuthzContext(db, organization.id, user.id, user.assurance);
  if (!authz) notFound();

  const roleIds = new Set(
    db.member_roles.filter((m) => m.organization_id === organization.id && m.user_id === user.id).map((m) => m.role_id),
  );
  const roleNames = db.roles.filter((r) => roleIds.has(r.id)).map((r) => r.name);

  const person = db.org_people.find((p) => p.id === authz.personId);
  const jobTitle = db.job_positions.find((j) => j.id === person?.job_position_id)?.name ?? null;

  return { user, organization, organizations: listOrganizationsFor(db, user.id), authz, roleNames, jobTitle };
});
