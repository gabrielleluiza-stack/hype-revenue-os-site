"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions da Execução. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) if (typeof value === "string") out[key] = value;
  return out;
}

function toState(result: CommandResult<object>, success: string, extra?: string): ActionState {
  return result.ok
    ? { status: "success", message: extra ? `${success} ${extra}` : success, at: Date.now() }
    : { status: "error", message: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
}

const base = (slug: string) => `/app/${slug}/execucao`;

async function act<R extends object>(
  slug: string,
  formData: FormData,
  command: (ctx: Awaited<ReturnType<typeof requireOrgContext>>["authz"], input: unknown) => CommandResult<R>,
  success: string | ((r: R) => string),
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (result.ok) revalidatePath(base(slug), "layout");
  return toState(result, result.ok ? (typeof success === "string" ? success : success(result)) : "");
}

export async function createPriorityAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.createPriority(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidatePath(base(slug), "layout");
  const params = new URLSearchParams({ criada: "1", ...(result.warning ? { aviso: result.warning } : {}) });
  redirect(`${base(slug)}/prioridades/${result.id}?${params}`);
}

export async function updatePriorityStatusAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  return act(slug, formData, executionCommands.updatePriorityStatus, (r) =>
    r.offerIssue
      ? "Atualização registrada. Se o problema precisa ser discutido, registre uma issue na lista da equipe."
      : "Atualização registrada.",
  );
}

export async function closePriorityAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.closePriority, "Prioridade encerrada.");
}

export async function reopenPriorityAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.reopenPriority, "Prioridade reaberta.");
}

export async function addMilestoneAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.addMilestone, "Marco incluído.");
}

export async function toggleMilestoneAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.toggleMilestone, "Marco atualizado.");
}

export async function activateCycleAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.activateCycle, "Ciclo ativado.");
}

export async function closeCycleAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.closeCycle, (r) =>
    r.copied ? `Ciclo encerrado. ${r.copied} prioridade(s) não concluída(s) copiada(s) para o próximo.` : "Ciclo encerrado.",
  );
}
