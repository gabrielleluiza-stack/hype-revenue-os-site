import { describe, expect, it } from "vitest";

import { buildSeed } from "@/demo/seed";
import { ROLE_TEMPLATES } from "@/core/authorization";

import { ORG } from "./support/demo";

const db = buildSeed();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("dados de demonstração", () => {
  it("são determinísticos: duas sementes iguais", () => {
    expect(buildSeed()).toEqual(db);
  });

  it("usam ids UUID e e-mails fictícios", () => {
    for (const p of db.org_people) {
      expect(p.id).toMatch(UUID);
      if (p.work_email) expect(p.work_email).toMatch(/\.example$/);
    }
    for (const p of db.profiles) expect(p.email).toMatch(/\.example$/);
  });

  it("respeitam as FKs compostas: toda referência fica na mesma organização (ADR-004)", () => {
    const same = (table: { id: string; organization_id: string }[], id: string | null, org: string) =>
      id === null || table.some((r) => r.id === id && r.organization_id === org);
    for (const p of db.org_people) {
      expect(same(db.departments, p.department_id, p.organization_id)).toBe(true);
      expect(same(db.job_positions, p.job_position_id, p.organization_id)).toBe(true);
      expect(same(db.org_people, p.manager_person_id, p.organization_id)).toBe(true);
    }
    for (const t of db.teams) expect(same(db.departments, t.department_id, t.organization_id)).toBe(true);
    for (const d of db.departments) {
      expect(same(db.departments, d.parent_id, d.organization_id)).toBe(true);
      expect(same(db.org_people, d.head_person_id, d.organization_id)).toBe(true);
    }
    for (const m of db.team_memberships) {
      expect(same(db.teams, m.team_id, m.organization_id)).toBe(true);
      expect(same(db.org_people, m.person_id, m.organization_id)).toBe(true);
    }
    for (const mr of db.member_roles) expect(same(db.roles, mr.role_id, mr.organization_id)).toBe(true);
  });

  it("pessoa vinculada a usuário exige vínculo de membro na mesma organização (ADR-006)", () => {
    for (const p of db.org_people.filter((x) => x.user_id))
      expect(db.organization_members.some((m) => m.organization_id === p.organization_id && m.user_id === p.user_id)).toBe(true);
  });

  it("cada organização recebe cópia dos quatro papéis-modelo e tem ao menos um org_admin", () => {
    for (const org of Object.values(ORG)) {
      expect(db.roles.filter((r) => r.organization_id === org).map((r) => r.key).sort()).toEqual(Object.keys(ROLE_TEMPLATES).sort());
      const admin = db.roles.find((r) => r.organization_id === org && r.key === "org_admin")!;
      expect(db.member_roles.some((mr) => mr.role_id === admin.id)).toBe(true);
    }
  });

  it("consultor externo tem expires_at (check do dicionário)", () => {
    for (const m of db.organization_members) if (m.member_type === "external_consultant") expect(m.expires_at).not.toBeNull();
  });

  it("pessoa desligada tem data de desligamento", () => {
    for (const p of db.org_people) if (p.employment_status === "terminated") expect(p.ended_on).not.toBeNull();
  });
});
