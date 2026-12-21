import { describe, expect, it } from "vitest";

import { createPerson, updatePerson } from "@/domains/org/commands/people";
import { assignMemberRole } from "@/domains/org/commands/roles";
import { DomainError, run } from "@/domains/org/commands/shared";
import { addTeamMember, createDepartment, createTeam, endTeamMembership } from "@/domains/org/commands/structure";
import { getPerson, listDirectory } from "@/domains/org/queries/directory";
import { listAudit } from "@/domains/org/queries/roles";

import { NOW, ORG, USER, ctxFor, freshDb, person } from "./support/demo";

const fail = (fn: () => unknown) => run(() => (fn(), {}));

describe("pessoas", () => {
  it("administração cadastra pessoa com auditoria e evento na mesma escrita", () => {
    const db = freshDb();
    const { id } = createPerson(db, ctxFor(db, "marina"), { full_name: "Nova Pessoa", work_email: "nova@nuvemagil.example" }, NOW);
    expect(db.org_people.find((p) => p.id === id)).toMatchObject({ organization_id: ORG.nuvem, user_id: null, created_by: USER.marina });
    expect(db.audit_log.at(-1)).toMatchObject({ action: "insert", table_name: "org_people", record_id: id, actor_user_id: USER.marina });
    expect(db.outbox_events.at(-1)).toMatchObject({ event_type: "org.person.created", aggregate_id: id });
  });

  it("gestor e colaboradora não cadastram pessoas", () => {
    const db = freshDb();
    for (const user of ["rafael", "bianca", "paulo"] as const)
      expect(fail(() => createPerson(db, ctxFor(db, user), { full_name: "Alguém" }))).toMatchObject({ ok: false });
    expect(db.audit_log).toHaveLength(0);
  });

  it("não aceita departamento, cargo ou gestor de outra organização (FK composta)", () => {
    const db = freshDb();
    const foreignDept = db.departments.find((d) => d.organization_id === ORG.litoral)!.id;
    const foreignPerson = person(db, "Roberta Alves", "litoral").id;
    const result = fail(() => createPerson(db, ctxFor(db, "marina"), { full_name: "X Y", department_id: foreignDept, manager_person_id: foreignPerson }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { department_id: expect.any(String), manager_person_id: expect.any(String) } });
  });

  it("valida nome e e-mail único entre pessoas ativas", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    expect(fail(() => createPerson(db, ctx, { full_name: "X" }))).toMatchObject({ fieldErrors: { full_name: expect.any(String) } });
    expect(fail(() => createPerson(db, ctx, { full_name: "Outra Bianca", work_email: "BIANCA.lemos@nuvemagil.example" }))).toMatchObject({
      fieldErrors: { work_email: expect.any(String) },
    });
  });

  it("impede ciclo na linha de gestão e gestor de si mesmo", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const rafael = person(db, "Rafael Tavares");
    const bianca = person(db, "Bianca Lemos");
    const base = { person_id: rafael.id, full_name: rafael.full_name, employment_status: "active" };
    expect(fail(() => updatePerson(db, ctx, { ...base, manager_person_id: bianca.id }))).toMatchObject({ fieldErrors: { manager_person_id: expect.stringMatching(/ciclo/) } });
    expect(fail(() => updatePerson(db, ctx, { ...base, manager_person_id: rafael.id }))).toMatchObject({ fieldErrors: { manager_person_id: expect.any(String) } });
  });

  it("desligar exige data de desligamento", () => {
    const db = freshDb();
    const diego = person(db, "Diego Martins");
    const result = fail(() => updatePerson(db, ctxFor(db, "marina"), { person_id: diego.id, full_name: diego.full_name, employment_status: "terminated" }));
    expect(result).toMatchObject({ fieldErrors: { ended_on: expect.any(String) } });
  });

  it("pessoa de outra organização responde como inexistente", () => {
    const db = freshDb();
    const roberta = person(db, "Roberta Alves", "litoral");
    const result = fail(() => updatePerson(db, ctxFor(db, "marina", "nuvem"), { person_id: roberta.id, full_name: "Hack", employment_status: "active" }));
    expect(result).toEqual({ ok: false, error: "Pessoa não encontrada." });
    expect(person(db, "Roberta Alves", "litoral").full_name).toBe("Roberta Alves");
  });

  it("salvar sem mudanças não grava auditoria", () => {
    const db = freshDb();
    const p = person(db, "Diego Martins");
    updatePerson(db, ctxFor(db, "marina"), {
      person_id: p.id, full_name: p.full_name, work_email: p.work_email, job_position_id: p.job_position_id,
      department_id: p.department_id, manager_person_id: p.manager_person_id, started_on: p.started_on, employment_status: p.employment_status,
    });
    expect(db.audit_log).toHaveLength(0);
  });
});

describe("leitura de pessoas", () => {
  it("o diretório mostra só a organização ativa", () => {
    const db = freshDb();
    const names = listDirectory(db, ctxFor(db, "marina", "litoral")).map((p) => p.fullName);
    expect(names).toHaveLength(9);
    expect(names).not.toContain("Rafael Tavares");
  });

  it("dados completos seguem o escopo; pessoa de outra organização não existe", () => {
    const db = freshDb();
    const helena = person(db, "Helena Vasconcelos").id;
    expect(getPerson(db, ctxFor(db, "rafael"), helena)?.details).toBeNull();
    expect(getPerson(db, ctxFor(db, "rafael"), person(db, "Bianca Lemos").id)?.details?.workEmail).toBe("bianca.lemos@nuvemagil.example");
    expect(getPerson(db, ctxFor(db, "paulo"), helena)?.details).toBeNull();
    expect(getPerson(db, ctxFor(db, "marina", "litoral"), helena)).toBeNull();
  });
});

describe("departamentos e equipes", () => {
  it("cria departamento e equipe, sem repetir nome", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const { id } = createDepartment(db, ctx, { name: "Parcerias", parent_id: db.departments[0].id });
    createTeam(db, ctx, { name: "Canais", department_id: id });
    expect(fail(() => createTeam(db, ctx, { name: "canais", department_id: id }))).toMatchObject({ fieldErrors: { name: expect.any(String) } });
    expect(fail(() => createDepartment(db, ctx, { name: "PARCERIAS", parent_id: db.departments[0].id }))).toMatchObject({ ok: false });
    expect(db.outbox_events.map((e) => e.event_type)).toEqual(["org.department.created", "org.team.created"]);
  });

  it("limita a árvore a 6 níveis", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    let parent: string | undefined;
    for (let i = 1; i <= 6; i++) parent = createDepartment(db, ctx, { name: `Nível ${i}`, parent_id: parent }).id;
    expect(fail(() => createDepartment(db, ctx, { name: "Nível 7", parent_id: parent }))).toMatchObject({ fieldErrors: { parent_id: expect.any(String) } });
  });

  it("vínculo de equipe: sem duplicar, e encerrar guarda o histórico", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "marina");
    const team = db.teams.find((t) => t.name === "Fechamento")!.id;
    const bianca = person(db, "Bianca Lemos").id;
    const { id } = addTeamMember(db, ctx, { team_id: team, person_id: bianca });
    expect(fail(() => addTeamMember(db, ctx, { team_id: team, person_id: bianca }))).toMatchObject({ ok: false });
    endTeamMembership(db, ctx, { membership_id: id }, NOW);
    expect(db.team_memberships.find((m) => m.id === id)?.ended_on).toBe("2026-12-20");
    expect(() => addTeamMember(db, ctx, { team_id: team, person_id: bianca })).not.toThrow();
  });

  it("só quem tem org.structure.manage altera a estrutura", () => {
    const db = freshDb();
    expect(fail(() => createDepartment(db, ctxFor(db, "rafael"), { name: "Paralelo" }))).toMatchObject({ ok: false });
  });
});

describe("papéis", () => {
  const roleId = (db: ReturnType<typeof freshDb>, key: string, org = ORG.nuvem) => db.roles.find((r) => r.organization_id === org && r.key === key)!.id;

  it("administração troca o papel de um membro, com auditoria", () => {
    const db = freshDb();
    assignMemberRole(db, ctxFor(db, "marina"), { user_id: USER.bianca, role_id: roleId(db, "manager") });
    expect(ctxFor(db, "bianca").grants.has("execution.priority.create")).toBe(true);
    expect(listAudit(db, ctxFor(db, "marina"))?.[0]).toMatchObject({ table_name: "member_roles", actorName: "Marina Couto" });
  });

  it("sempre resta alguém na Administração", () => {
    const db = freshDb();
    const result = fail(() => assignMemberRole(db, ctxFor(db, "marina"), { user_id: USER.marina, role_id: roleId(db, "member") }));
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/Administração/) });
  });

  it("consultor externo não recebe papel com admin.* ou people.*", () => {
    const db = freshDb();
    expect(fail(() => assignMemberRole(db, ctxFor(db, "marina"), { user_id: USER.paulo, role_id: roleId(db, "org_admin") }))).toMatchObject({ ok: false });
  });

  it("ninguém concede a si mesmo permissões que não possui", () => {
    const db = freshDb();
    // Papel personalizado que só administra papéis.
    db.roles.push({ id: "11111111-1111-4111-8111-111111111111", organization_id: ORG.nuvem, key: "roles_only", name: "Só papéis", description: null, is_system: false, created_at: "", updated_at: "", archived_at: null });
    db.role_permissions.push({ organization_id: ORG.nuvem, role_id: "11111111-1111-4111-8111-111111111111", permission_key: "admin.roles.manage", scope: "org" });
    db.member_roles.push({ organization_id: ORG.nuvem, user_id: USER.rafael, role_id: "11111111-1111-4111-8111-111111111111", granted_by: USER.marina, granted_at: "" });
    const result = fail(() => assignMemberRole(db, ctxFor(db, "rafael"), { user_id: USER.rafael, role_id: roleId(db, "org_admin") }));
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/a si mesmo/) });
  });

  it("papel de outra organização é recusado", () => {
    const db = freshDb();
    expect(fail(() => assignMemberRole(db, ctxFor(db, "marina"), { user_id: USER.bianca, role_id: roleId(db, "org_admin", ORG.litoral) }))).toMatchObject({ ok: false });
  });

  it("registro de alterações só para admin.audit.read", () => {
    const db = freshDb();
    expect(listAudit(db, ctxFor(db, "rafael"))).toBeNull();
    expect(listAudit(db, ctxFor(db, "marina"))).toEqual([]);
  });
});

it("DomainError carrega os erros por campo", () => {
  expect(new DomainError("x", { a: "b" }).fieldErrors).toEqual({ a: "b" });
});
