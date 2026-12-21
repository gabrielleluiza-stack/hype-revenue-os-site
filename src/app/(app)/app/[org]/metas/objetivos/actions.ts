"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions dos objetivos (HU-EXE-13). Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) if (typeof value === "string") out[key] = value;
  return out;
}

const toState = (result: CommandResult<object>, success: string): ActionState =>
  result.ok
    ? { status: "success", message: success, at: Date.now() }
    : { status: "error", message: result.error, fieldErrors: result.fieldErrors, at: Date.now() };

const revalidate = (slug: string) => {
  revalidatePath(`/app/${slug}/metas`, "layout");
  revalidatePath(`/app/${slug}/execucao`, "layout");
  revalidatePath(`/app/${slug}`, "page");
};

type Ctx = Awaited<ReturnType<typeof requireOrgContext>>["authz"];
type Command = (ctx: Ctx, input: unknown) => CommandResult<{ id: string }>;

/** Grava e volta ao detalhe do objetivo com um aviso (o formulário que disparou some da tela). */
async function actAndShow(slug: string, formData: FormData, command: Command, done: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/metas/objetivos/${result.id}?feito=${done}`);
}

export async function saveGoalAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.saveGoal, formData.get("goal_id") ? "salvo" : "criado");
}

export async function activateGoalAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.activateGoal, "ativado");
}

export async function closeGoalAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.closeGoal, "fechado");
}

export async function reopenGoalAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.reopenGoal, "reaberto");
}

export async function linkPriorityAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.linkPriority, formData.get("unlink") === "1" ? "desligada" : "ligada");
}
