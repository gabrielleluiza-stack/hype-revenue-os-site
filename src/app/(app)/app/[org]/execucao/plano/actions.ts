"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions do Plano Estratégico (HU-EXE-14). Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
function fields(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) if (typeof value === "string" && key !== "annual_goal_ids") out[key] = value;
  out.annual_goal_ids = formData.getAll("annual_goal_ids").filter((v): v is string => typeof v === "string");
  return out;
}

const revalidate = (slug: string) => {
  revalidatePath(`/app/${slug}/execucao`, "layout");
  revalidatePath(`/app/${slug}`, "page");
};

export async function savePlanDraftAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.savePlanDraft(authz, fields(formData));
  if (!result.ok) return { status: "error", message: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
  revalidate(slug);
  return { status: "success", message: "Rascunho salvo. A versão publicada não mudou.", at: Date.now() };
}

export async function publishPlanAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.publishPlan(authz, { change_note: formData.get("change_note") });
  if (!result.ok) return { status: "error", message: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
  revalidate(slug);
  redirect(`/app/${slug}/execucao/plano?feito=publicado`);
}
