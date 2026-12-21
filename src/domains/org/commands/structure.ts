import { z } from "zod";

import type { AuthzContext } from "@/core/authorization";
import type { DepartmentRow, TeamMembershipRow, TeamRow } from "@/demo/schema";

import { ORG_EVENTS } from "../events";
import type { OrgTables } from "../types";
import { DomainError, optionalId, parseInput, record, requirePermission } from "./shared";

const name = z.string().trim().min(2, "Use de 2 a 80 caracteres.").max(80, "Use de 2 a 80 caracteres.");
const MAX_DEPARTMENT_DEPTH = 6;

export const createDepartmentSchema = z.object({
  name,
  parent_id: z.preprocess(optionalId, z.uuid().optional()),
});

export function createDepartment(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "org.structure.manage");
  const v = parseInput(createDepartmentSchema, input);
  const org = ctx.organizationId;
  const active = tx.departments.filter((d) => d.organization_id === org && !d.archived_at);

  if (v.parent_id) {
    if (!active.some((d) => d.id === v.parent_id))
      throw new DomainError("Confira os campos destacados.", { parent_id: "Departamento não encontrado." });
    let depth = 1;
    let cursor: string | null = v.parent_id;
    while (cursor) {
      depth += 1;
      cursor = active.find((d) => d.id === cursor)?.parent_id ?? null;
    }
    if (depth > MAX_DEPARTMENT_DEPTH)
      throw new DomainError("Confira os campos destacados.", { parent_id: `A árvore aceita até ${MAX_DEPARTMENT_DEPTH} níveis.` });
  }
  const parent = v.parent_id ?? null;
  if (active.some((d) => d.parent_id === parent && d.name.toLowerCase() === v.name.toLowerCase()))
    throw new DomainError("Confira os campos destacados.", { name: "Já existe um departamento com este nome aqui." });

  const stamp = now.toISOString();
  const row: DepartmentRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    name: v.name,
    parent_id: parent,
    head_person_id: null,
    created_at: stamp,
    updated_at: stamp,
    archived_at: null,
  };
  tx.departments.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "departments",
      id: row.id,
      before: null,
      after: row,
      event: ORG_EVENTS.departmentCreated,
      aggregate: "departments",
      payload: { department_id: row.id, parent_id: row.parent_id },
    },
    now,
  );
  return { id: row.id };
}

export const createTeamSchema = z.object({ name, department_id: z.uuid("Escolha o departamento.") });

export function createTeam(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "org.structure.manage");
  const v = parseInput(createTeamSchema, input);
  const org = ctx.organizationId;
  if (!tx.departments.some((d) => d.id === v.department_id && d.organization_id === org && !d.archived_at))
    throw new DomainError("Confira os campos destacados.", { department_id: "Departamento não encontrado." });
  if (tx.teams.some((t) => t.organization_id === org && !t.archived_at && t.name.toLowerCase() === v.name.toLowerCase()))
    throw new DomainError("Confira os campos destacados.", { name: "Já existe uma equipe com este nome." });

  const stamp = now.toISOString();
  const row: TeamRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    department_id: v.department_id,
    name: v.name,
    lead_person_id: null,
    created_at: stamp,
    updated_at: stamp,
    archived_at: null,
  };
  tx.teams.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "teams",
      id: row.id,
      before: null,
      after: row,
      event: ORG_EVENTS.teamCreated,
      aggregate: "teams",
      payload: { team_id: row.id, department_id: row.department_id },
    },
    now,
  );
  return { id: row.id };
}

export const addTeamMemberSchema = z.object({
  team_id: z.uuid(),
  person_id: z.uuid("Escolha a pessoa."),
  role_in_team: z.enum(["member", "lead"]).default("member"),
});

export function addTeamMember(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "org.structure.manage");
  const v = parseInput(addTeamMemberSchema, input);
  const org = ctx.organizationId;
  if (!tx.teams.some((t) => t.id === v.team_id && t.organization_id === org && !t.archived_at))
    throw new DomainError("Equipe não encontrada.");
  const person = tx.org_people.find((p) => p.id === v.person_id && p.organization_id === org && !p.archived_at);
  if (!person) throw new DomainError("Confira os campos destacados.", { person_id: "Pessoa não encontrada." });
  if (person.employment_status === "terminated")
    throw new DomainError("Confira os campos destacados.", { person_id: "Pessoa desligada não entra em equipe." });
  // Índice único parcial (team_id, person_id) where ended_on is null.
  if (tx.team_memberships.some((m) => m.team_id === v.team_id && m.person_id === v.person_id && !m.ended_on))
    throw new DomainError("Confira os campos destacados.", { person_id: "Esta pessoa já está na equipe." });

  const row: TeamMembershipRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    team_id: v.team_id,
    person_id: v.person_id,
    role_in_team: v.role_in_team,
    started_on: now.toISOString().slice(0, 10),
    ended_on: null,
  };
  tx.team_memberships.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "team_memberships",
      id: row.id,
      before: null,
      after: row,
      event: ORG_EVENTS.teamMembershipStarted,
      aggregate: "team_memberships",
      payload: { team_id: row.team_id, person_id: row.person_id },
    },
    now,
  );
  return { id: row.id };
}

export const endTeamMembershipSchema = z.object({ membership_id: z.uuid() });

/** Encerrar grava ended_on em vez de apagar, para preservar o histórico (dicionário). */
export function endTeamMembership(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "org.structure.manage");
  const v = parseInput(endTeamMembershipSchema, input);
  const index = tx.team_memberships.findIndex(
    (m) => m.id === v.membership_id && m.organization_id === ctx.organizationId && !m.ended_on,
  );
  if (index < 0) throw new DomainError("Vínculo não encontrado.");
  const before = tx.team_memberships[index];
  const after = { ...before, ended_on: now.toISOString().slice(0, 10) };
  tx.team_memberships[index] = after;
  record(
    tx,
    ctx,
    {
      action: "update",
      table: "team_memberships",
      id: after.id,
      before,
      after,
      event: ORG_EVENTS.teamMembershipEnded,
      aggregate: "team_memberships",
      payload: { team_id: after.team_id, person_id: after.person_id },
    },
    now,
  );
  return { id: after.id };
}
