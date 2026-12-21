"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions das issues. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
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
  revalidatePath(`/app/${slug}/execucao`, "layout");
  revalidatePath(`/app/${slug}/tarefas`, "layout");
};

type Command = (ctx: Awaited<ReturnType<typeof requireOrgContext>>["authz"], input: unknown) => CommandResult<object>;

async function act(slug: string, formData: FormData, command: Command, success: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(result, success);
}

export async function createIssueAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.createIssue(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/execucao/issues/${result.id}?criada=1`);
}

export async function setIssueRankAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.setIssueRank, "Top 3 atualizado.");
}

/**
 * Resolver, descartar e reabrir trocam o formulário da tela por outro: a confirmação vem na URL
 * e aparece no topo do detalhe, em vez de sumir junto com o formulário.
 */
async function closeAndShow(slug: string, formData: FormData, command: Command, done: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  const tasks = "tasks" in result && typeof result.tasks === "number" && result.tasks > 0 ? `&tarefas=${result.tasks}` : "";
  redirect(`/app/${slug}/execucao/issues/${String(formData.get("issue_id"))}?feito=${done}${tasks}`);
}

export async function resolveIssueAction(slug: string, _prev: ActionState, formData: FormData) {
  return closeAndShow(slug, formData, executionCommands.resolveIssue, "resolvida");
}

export async function dropIssueAction(slug: string, _prev: ActionState, formData: FormData) {
  return closeAndShow(slug, formData, executionCommands.dropIssue, "descartada");
}

export async function reopenIssueAction(slug: string, _prev: ActionState, formData: FormData) {
  return closeAndShow(slug, formData, executionCommands.reopenIssue, "reaberta");
}

export async function moveIssueAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.moveIssue, "Issue movida.");
}
