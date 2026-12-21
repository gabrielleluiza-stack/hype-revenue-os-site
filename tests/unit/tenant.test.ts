import { describe, expect, it } from "vitest";

import { listOrganizationsFor, resolveActiveOrganization } from "@/core/tenant/organizations";
import { demoProfiles } from "@/demo/fixtures/profiles";

import { NOW, USER, freshDb } from "./support/demo";

describe("organização ativa (ADR-004)", () => {
  it("resolve a organização quando o usuário é membro", () => {
    expect(resolveActiveOrganization(freshDb(), USER.bianca, "nuvem-agil", NOW)?.name).toBe("Nuvem Ágil Software");
  });

  it("devolve null para organização de que o usuário não é membro, como se não existisse", () => {
    const db = freshDb();
    expect(resolveActiveOrganization(db, USER.bianca, "litoral-dados", NOW)).toBeNull();
    expect(resolveActiveOrganization(db, USER.bianca, "nao-existe", NOW)).toBeNull();
  });

  it("lista só as organizações do usuário", () => {
    const db = freshDb();
    expect(listOrganizationsFor(db, USER.bianca, NOW).map((o) => o.slug)).toEqual(["nuvem-agil"]);
    expect(listOrganizationsFor(db, USER.marina, NOW).map((o) => o.slug)).toEqual(["nuvem-agil", "litoral-dados"]);
  });

  it("membro suspenso perde o acesso", () => {
    const db = freshDb();
    db.organization_members.find((m) => m.user_id === USER.rafael)!.status = "suspended";
    expect(resolveActiveOrganization(db, USER.rafael, "nuvem-agil", NOW)).toBeNull();
  });

  it("consultor externo perde o acesso depois de expires_at", () => {
    const db = freshDb();
    expect(resolveActiveOrganization(db, USER.paulo, "nuvem-agil", NOW)).not.toBeNull();
    expect(resolveActiveOrganization(db, USER.paulo, "nuvem-agil", new Date("2027-07-01T00:00:00Z"))).toBeNull();
  });

  it("conta só pessoas não desligadas", () => {
    expect(resolveActiveOrganization(freshDb(), USER.marina, "nuvem-agil", NOW)?.headcount).toBe(26);
    expect(resolveActiveOrganization(freshDb(), USER.marina, "litoral-dados", NOW)?.headcount).toBe(9);
  });

  it("todos os perfis de demonstração têm e-mail fictício (.example)", () => {
    for (const p of demoProfiles) expect(p.email).toMatch(/\.example$/);
  });
});
