import type { OrganizationRow } from "../schema";
import { SEEDED_AT, demoId } from "./ids";

/**
 * Organizações fictícias do modo demonstração (D-12).
 * Duas organizações, para provar o isolamento: um perfil que não pertence à segunda não a enxerga.
 */
function organization(n: number, slug: string, name: string, segment: string): OrganizationRow {
  return {
    id: demoId("organization", n, 1),
    name,
    slug,
    status: "active",
    timezone: "America/Sao_Paulo",
    locale: "pt-BR",
    default_currency: "BRL",
    week_starts_on: 1,
    fiscal_year_start_month: 1,
    is_platform_owner: false,
    settings: { segment },
    created_at: SEEDED_AT,
    updated_at: SEEDED_AT,
    archived_at: null,
  };
}

export const NUVEM = 1;
export const LITORAL = 2;

export const demoOrganizations: OrganizationRow[] = [
  organization(NUVEM, "nuvem-agil", "Nuvem Ágil Software", "SaaS B2B de gestão de projetos"),
  organization(LITORAL, "litoral-dados", "Litoral Dados", "SaaS B2B de análise de dados"),
];
