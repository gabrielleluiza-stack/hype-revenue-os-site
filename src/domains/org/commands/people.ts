import { z } from "zod";

import { diffColumns } from "@/core/audit";
import { authorize, type AuthzContext } from "@/core/authorization";
import type { OrgPersonRow } from "@/demo/schema";

import { ORG_EVENTS } from "../events";
import type { OrgTables } from "../types";
import { DomainError, optionalId, parseInput, record, requirePermission } from "./shared";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.");

const personFields = {
  full_name: z.string().trim().min(2, "Use de 2 a 120 caracteres.").max(120, "Use de 2 a 120 caracteres."),
  work_email: z.preprocess(optionalId, z.email("E-mail inválido.").max(254).optional()),
  job_position_id: z.preprocess(optionalId, z.uuid().optional()),
  department_id: z.preprocess(optionalId, z.uuid().optional()),
  manager_person_id: z.preprocess(optionalId, z.uuid().optional()),
  started_on: z.preprocess(optionalId, date.optional()),
};

export const createPersonSchema = z.object(personFields);

export const updatePersonSchema = z
  .object({
    ...personFields,
    person_id: z.uuid(),
    employment_status: z.enum(["active", "on_leave", "terminated"]),
    ended_on: z.preprocess(optionalId, date.optional()),
  })
  .superRefine((v, c) => {
    if (v.employment_status === "terminated" && !v.ended_on)
      c.addIssue({ code: "custom", path: ["ended_on"], message: "Informe a data de desligamento." });
    if (v.ended_on && v.started_on && v.ended_on < v.started_on)
      c.addIssue({ code: "custom", path: ["ended_on"], message: "O desligamento não pode ser antes do início." });
  });

/** FKs compostas (organization_id, x_id): a referência tem de ser da mesma organização. */
function checkReferences(tx: OrgTables, org: string, v: z.infer<typeof createPersonSchema>, selfId?: string) {
  const errors: Record<string, string> = {};
  if (v.job_position_id && !tx.job_positions.some((j) => j.id === v.job_position_id && j.organization_id === org))
    errors.job_position_id = "Cargo não encontrado.";
  if (v.department_id && !tx.departments.some((d) => d.id === v.department_id && d.organization_id === org))
    errors.department_id = "Departamento não encontrado.";
  if (v.manager_person_id) {
    if (!tx.org_people.some((p) => p.id === v.manager_person_id && p.organization_id === org))
      errors.manager_person_id = "Gestor não encontrado.";
    else if (selfId && v.manager_person_id === selfId) errors.manager_person_id = "A pessoa não pode ser gestora de si mesma.";
    else if (selfId) {
      // Trigger do dicionário: impede ciclos na linha de gestão.
      let cursor: string | null = v.manager_person_id;
      const seen = new Set<string>();
      while (cursor && !seen.has(cursor)) {
        if (cursor === selfId) {
          errors.manager_person_id = "Isso criaria um ciclo na linha de gestão.";
          break;
        }
        seen.add(cursor);
        cursor = tx.org_people.find((p) => p.id === cursor)?.manager_person_id ?? null;
      }
    }
  }
  if (v.work_email) {
    const email = v.work_email.toLowerCase();
    const taken = tx.org_people.some(
      (p) =>
        p.organization_id === org &&
        p.id !== selfId &&
        !p.archived_at &&
        p.employment_status !== "terminated" &&
        p.work_email?.toLowerCase() === email,
    );
    if (taken) errors.work_email = "Outra pessoa ativa já usa este e-mail.";
  }
  if (Object.keys(errors).length) throw new DomainError("Confira os campos destacados.", errors);
}

export function createPerson(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "people.person.manage");
  if (!authorize(ctx, "people.person.manage", {})) throw new DomainError("Seu papel só edita pessoas do seu escopo.");
  const v = parseInput(createPersonSchema, input);
  checkReferences(tx, ctx.organizationId, v);

  const stamp = now.toISOString();
  const row: OrgPersonRow = {
    id: crypto.randomUUID(),
    organization_id: ctx.organizationId,
    user_id: null,
    full_name: v.full_name,
    work_email: v.work_email?.toLowerCase() ?? null,
    job_position_id: v.job_position_id ?? null,
    department_id: v.department_id ?? null,
    manager_person_id: v.manager_person_id ?? null,
    employment_status: "active",
    started_on: v.started_on ?? null,
    ended_on: null,
    created_by: ctx.userId,
    created_at: stamp,
    updated_at: stamp,
    archived_at: null,
  };
  tx.org_people.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "org_people",
      id: row.id,
      before: null,
      after: row,
      event: ORG_EVENTS.personCreated,
      aggregate: "org_people",
      payload: { person_id: row.id, department_id: row.department_id, manager_person_id: row.manager_person_id },
    },
    now,
  );
  return { id: row.id };
}

export function updatePerson(tx: OrgTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "people.person.manage");
  const v = parseInput(updatePersonSchema, input);
  const index = tx.org_people.findIndex((p) => p.id === v.person_id && p.organization_id === ctx.organizationId);
  // Fora da organização ou do escopo: mesma resposta, sem revelar que existe (ADR-004).
  if (index < 0) throw new DomainError("Pessoa não encontrada.");
  const before = tx.org_people[index];
  if (!authorize(ctx, "people.person.manage", { ownerUserIds: [before.user_id], personId: before.id }))
    throw new DomainError("Pessoa não encontrada.");
  checkReferences(tx, ctx.organizationId, v, before.id);

  const after: OrgPersonRow = {
    ...before,
    full_name: v.full_name,
    work_email: v.work_email?.toLowerCase() ?? null,
    job_position_id: v.job_position_id ?? null,
    department_id: v.department_id ?? null,
    manager_person_id: v.manager_person_id ?? null,
    started_on: v.started_on ?? null,
    employment_status: v.employment_status,
    ended_on: v.employment_status === "terminated" ? (v.ended_on ?? null) : null,
    updated_at: now.toISOString(),
  };
  if (diffColumns(before, after).length === 0) return { id: before.id }; // nada mudou: nada a gravar
  tx.org_people[index] = after;
  record(
    tx,
    ctx,
    {
      action: "update",
      table: "org_people",
      id: after.id,
      before,
      after,
      event: ORG_EVENTS.personUpdated,
      aggregate: "org_people",
      payload: { person_id: after.id, employment_status: after.employment_status },
    },
    now,
  );
  return { id: after.id };
}
