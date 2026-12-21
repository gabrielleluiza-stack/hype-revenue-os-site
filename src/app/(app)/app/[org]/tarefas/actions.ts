"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions das tarefas. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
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
  revalidatePath(`/app/${slug}/tarefas`, "layout");
  revalidatePath(`/app/${slug}/execucao`, "layout");
};

type Command = (ctx: Awaited<ReturnType<typeof requireOrgContext>>["authz"], input: unknown) => CommandResult<object>;

async function act(slug: string, formData: FormData, command: Command, success: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(result, success);
}

export async function createTaskAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.createTask(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/tarefas/${result.id}?criada=1`);
}

export async function completeTaskAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.changeTaskStatus, "Tarefa concluída.");
}

/**
 * No detalhe, mudar o status, cancelar e reabrir trocam os formulários da tela: a confirmação vem na URL
 * e aparece no topo, em vez de sumir junto com o formulário.
 */
async function changeAndShow(slug: string, formData: FormData, command: Command, done: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/tarefas/${String(formData.get("task_id"))}?feito=${done}`);
}

export async function changeTaskStatusAction(slug: string, _prev: ActionState, formData: FormData) {
  return changeAndShow(slug, formData, executionCommands.changeTaskStatus, String(formData.get("status")));
}

export async function cancelTaskAction(slug: string, _prev: ActionState, formData: FormData) {
  return changeAndShow(slug, formData, executionCommands.cancelTask, "canceled");
}

export async function reopenTaskAction(slug: string, _prev: ActionState, formData: FormData) {
  return changeAndShow(slug, formData, executionCommands.reopenTask, "reopened");
}

export async function addDependencyAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.addDependency, "Dependência adicionada.");
}

export async function removeDependencyAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.removeDependency, "Dependência removida.");
}
