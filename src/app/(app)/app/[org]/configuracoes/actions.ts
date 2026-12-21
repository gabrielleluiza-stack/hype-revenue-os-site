"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import { config } from "@/core/config/env";
import { requireOrgContext } from "@/core/tenant/context";
import { resetDemoDb } from "@/demo/store";
import { orgCommands, type CommandResult } from "@/domains/org";

/**
 * Server Actions das Configurações. O navegador só envia o formulário; quem valida, autoriza
 * e grava é o comando do domínio, no servidor (ADR-003).
 */
function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) if (typeof value === "string") out[key] = value;
  return out;
}

function toState(result: CommandResult, success: string): ActionState {
  return result.ok
    ? { status: "success", message: success, at: Date.now() }
    : { status: "error", message: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
}

const settings = (slug: string) => `/app/${slug}/configuracoes`;

export async function createPersonAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.createPerson(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidatePath(settings(slug), "layout");
  redirect(`${settings(slug)}/pessoas/${result.id}?salvo=1`);
}

export async function updatePersonAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.updatePerson(authz, fields(formData));
  if (result.ok) revalidatePath(settings(slug), "layout");
  return toState(result, "Alterações salvas.");
}

export async function createDepartmentAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.createDepartment(authz, fields(formData));
  if (result.ok) revalidatePath(settings(slug), "layout");
  return toState(result, "Departamento criado.");
}

export async function createTeamAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.createTeam(authz, fields(formData));
  if (result.ok) revalidatePath(settings(slug), "layout");
  return toState(result, "Equipe criada.");
}

export async function addTeamMemberAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.addTeamMember(authz, fields(formData));
  if (result.ok) revalidatePath(settings(slug), "layout");
  return toState(result, "Pessoa incluída na equipe.");
}

export async function endTeamMembershipAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.endTeamMembership(authz, fields(formData));
  if (result.ok) revalidatePath(settings(slug), "layout");
  return toState(result, "Pessoa retirada da equipe. O histórico fica guardado.");
}

export async function assignRoleAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = orgCommands.assignMemberRole(authz, fields(formData));
  if (result.ok) revalidatePath(`/app/${slug}`, "layout");
  return toState(result, "Papel atualizado.");
}

/** Volta aos dados fictícios iniciais. Só existe no modo demonstração. */
export async function resetDemoDataAction(slug: string): Promise<void> {
  await requireOrgContext(slug);
  if (config.dataSource !== "demo") throw new Error("Só existe no modo demonstração.");
  resetDemoDb();
  revalidatePath("/app", "layout");
  redirect(`${settings(slug)}/dados-demo?reiniciado=1`);
}
