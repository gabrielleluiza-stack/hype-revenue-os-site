import { activeMembership } from "@/core/authorization";
import type { DemoDatabase } from "@/demo/schema";

export type Organization = {
  id: string;
  slug: string;
  name: string;
  segment: string;
  /** Pessoas ativas ou afastadas (não desligadas). */
  headcount: number;
};

type TenantSnapshot = Pick<DemoDatabase, "organizations" | "organization_members" | "org_people"> &
  Parameters<typeof activeMembership>[0];

function toOrganization(db: TenantSnapshot, row: DemoDatabase["organizations"][number]): Organization {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    segment: row.settings.segment ?? "",
    headcount: db.org_people.filter(
      (p) => p.organization_id === row.id && !p.archived_at && p.employment_status !== "terminated",
    ).length,
  };
}

/** Organizações em que o usuário é membro ativo. */
export function listOrganizationsFor(db: TenantSnapshot, userId: string, now = new Date()): Organization[] {
  return db.organizations
    .filter((org) => !org.archived_at && activeMembership(db, org.id, userId, now))
    .map((org) => toOrganization(db, org));
}

/**
 * Organização ativa (ADR-004): vem da URL e é conferida contra os vínculos do usuário.
 * Retorna null quando a organização não existe OU o usuário não é membro ativo,
 * para que a rota responda 404 nos dois casos e não revele que ela existe.
 */
export function resolveActiveOrganization(
  db: TenantSnapshot,
  userId: string,
  slug: string,
  now = new Date(),
): Organization | null {
  const row = db.organizations.find((org) => org.slug === slug && !org.archived_at);
  if (!row || !activeMembership(db, row.id, userId, now)) return null;
  return toOrganization(db, row);
}
