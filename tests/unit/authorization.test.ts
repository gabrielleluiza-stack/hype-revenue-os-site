import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { PERMISSIONS, ROLE_TEMPLATES, authorize, buildAuthzContext, can, scopesFor, type PermissionKey } from "@/core/authorization";

import { NOW, ORG, USER, ctxFor, freshDb, person } from "./support/demo";

const yaml = parse(readFileSync("docs/05-security/permission-matrix.yaml", "utf8"));

describe("matriz de permissões gerada do YAML (ADR-005)", () => {
  it("o arquivo gerado confere com o YAML", () => {
    expect(() => execFileSync("node", ["scripts/gen-permissions.mjs", "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("tem as 32 permissões e os 4 papéis-modelo", () => {
    expect(Object.keys(PERMISSIONS)).toHaveLength(32);
    expect(Object.keys(ROLE_TEMPLATES)).toEqual(["org_admin", "manager", "member", "external_consultant"]);
  });

  // Um positivo por célula preenchida e um negativo por célula vazia, para cada papel-modelo.
  const users = { org_admin: "marina", manager: "rafael", member: "bianca", external_consultant: "paulo" } as const;
  for (const [role, user] of Object.entries(users)) {
    it(`${role}: cada célula da matriz vale, e o que não está nela é negado`, () => {
      const ctx = ctxFor(freshDb(), user);
      const cells: Record<string, string> = yaml.roles[role].permissions;
      for (const key of Object.keys(PERMISSIONS) as PermissionKey[]) {
        if (cells[key]) expect(scopesFor(ctx, key), `${role} ${key}`).toEqual([cells[key]]);
        else expect(can(ctx, key), `${role} ${key} deveria ser negada`).toBe(false);
      }
    });
  }
});

describe("authorize: escopos", () => {
  const db = freshDb();
  const rafael = ctxFor(db, "rafael");
  const bianca = ctxFor(db, "bianca");
  const team = (name: string) => db.teams.find((t) => t.name === name)!.id;
  const dept = (name: string) => db.departments.find((d) => d.name === name && d.organization_id === ORG.nuvem)!.id;

  it("deny by default: permissão desconhecida ou não concedida é negada", () => {
    expect(authorize(bianca, "admin.members.manage")).toBe(false);
    expect(authorize(bianca, "people.person.manage", { personId: bianca.personId })).toBe(false);
  });

  it("own: colaboradora vê os próprios dados completos, não os de colegas", () => {
    expect(authorize(bianca, "people.person.read", { personId: person(db, "Bianca Lemos").id })).toBe(true);
    expect(authorize(bianca, "people.person.read", { personId: person(db, "Diego Martins").id })).toBe(false);
  });

  it("reports: gestor alcança a linha de gestão inteira, inclusive indireta, e mais ninguém", () => {
    expect(authorize(rafael, "people.person.read", { personId: person(db, "Larissa Prado").id })).toBe(true);
    expect(authorize(rafael, "people.person.read", { personId: person(db, "Bianca Lemos").id })).toBe(true);
    expect(authorize(rafael, "people.person.read", { personId: person(db, "Helena Vasconcelos").id })).toBe(false);
    expect(authorize(rafael, "people.person.read", { personId: person(db, "Marina Couto").id })).toBe(false);
  });

  it("department: gestor alcança equipes e registros do próprio departamento e subárvore", () => {
    expect(authorize(rafael, "execution.task.read", { teamId: team("Pré-vendas") })).toBe(true);
    expect(authorize(rafael, "execution.task.read", { departmentId: dept("Comercial") })).toBe(true);
    expect(authorize(rafael, "execution.task.read", { teamId: team("Squad Plataforma") })).toBe(false);
    expect(authorize(rafael, "execution.task.read", { departmentId: dept("Marketing") })).toBe(false);
  });

  it("team: colaboradora alcança só as equipes de que participa", () => {
    expect(authorize(bianca, "execution.task.read", { teamId: team("Pré-vendas") })).toBe(true);
    expect(authorize(bianca, "execution.task.read", { teamId: team("Fechamento") })).toBe(false);
  });

  it("registro sem equipe nem departamento (nível empresa) só aparece para department/org, salvo o responsável", () => {
    expect(authorize(bianca, "execution.task.read", {})).toBe(false);
    expect(authorize(bianca, "execution.task.read", { ownerUserIds: [USER.bianca] })).toBe(true);
  });

  it("o responsável lê o próprio registro, mas não ganha escrita fora do escopo por isso", () => {
    expect(authorize(bianca, "execution.task.update", { ownerUserIds: [USER.bianca] })).toBe(true);
    expect(authorize(bianca, "execution.task.update", { ownerUserIds: [USER.rafael], teamId: team("Pré-vendas") })).toBe(false);
  });
});

describe("authorize: limites fixos", () => {
  it("admin.* exige aal2: sessão aal1 é negada, aal2 é aceita", () => {
    const db = freshDb();
    expect(can(ctxFor(db, "marina", "nuvem", "aal1"), "admin.roles.manage")).toBe(false);
    expect(can(ctxFor(db, "marina", "nuvem", "aal1"), "people.person.manage")).toBe(true);
    expect(can(ctxFor(db, "marina", "nuvem", "aal2"), "admin.roles.manage")).toBe(true);
  });

  it("consultor externo nunca recebe admin.* nem people.*, mesmo com papel editado", () => {
    const db = freshDb();
    const role = db.roles.find((r) => r.organization_id === ORG.nuvem && r.key === "external_consultant")!;
    db.role_permissions.push(
      { organization_id: ORG.nuvem, role_id: role.id, permission_key: "admin.members.manage", scope: "org" },
      { organization_id: ORG.nuvem, role_id: role.id, permission_key: "people.person.read", scope: "org" },
    );
    const paulo = ctxFor(db, "paulo");
    expect(can(paulo, "admin.members.manage")).toBe(false);
    expect(can(paulo, "people.person.read")).toBe(false);
  });

  it("escopo fora de allowed_scopes é ignorado", () => {
    const db = freshDb();
    const role = db.roles.find((r) => r.organization_id === ORG.nuvem && r.key === "member")!;
    db.role_permissions.push({ organization_id: ORG.nuvem, role_id: role.id, permission_key: "org.structure.manage", scope: "team" });
    expect(can(ctxFor(db, "bianca"), "org.structure.manage")).toBe(false);
  });

  it("papel de outra organização não concede nada (isolamento)", () => {
    const db = freshDb();
    const foreignAdmin = db.roles.find((r) => r.organization_id === ORG.litoral && r.key === "org_admin")!;
    db.member_roles.push({ organization_id: ORG.nuvem, user_id: USER.bianca, role_id: foreignAdmin.id, granted_by: USER.marina, granted_at: NOW.toISOString() });
    expect(can(ctxFor(db, "bianca"), "admin.members.manage")).toBe(false);
  });

  it("quem não é membro não tem contexto (a rota responde 404)", () => {
    expect(buildAuthzContext(freshDb(), ORG.litoral, USER.bianca, "demo", NOW)).toBeNull();
  });
});
