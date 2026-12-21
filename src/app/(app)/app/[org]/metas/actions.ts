"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { metricsCommands } from "@/domains/metrics";

/** Server Actions do catálogo de métricas. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries())
    if (typeof value === "string") out[key] = value;
  return out;
}

const fail = (
  result: Extract<CommandResult<object>, { ok: false }>,
): ActionState => ({
  status: "error",
  message: result.error,
  fieldErrors: result.fieldErrors,
  at: Date.now(),
});

const revalidate = (slug: string) => {
  revalidatePath(`/app/${slug}/metas`, "layout");
  revalidatePath(`/app/${slug}/execucao`, "layout");
};

export async function createMetricAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.createMetric(authz, fields(formData));
  if (!result.ok) return fail(result);
  revalidate(slug);
  redirect(`/app/${slug}/metas/${result.id}?criada=1`);
}

export async function updateMetricAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.updateMetric(authz, fields(formData));
  if (!result.ok) return fail(result);
  revalidate(slug);
  redirect(
    `/app/${slug}/metas/${result.id}?${result.versioned ? `versao=${result.version}` : "salva=1"}`,
  );
}

export async function setTargetAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.setTarget(authz, fields(formData));
  if (!result.ok) return fail(result);
  revalidate(slug);
  return {
    status: "success",
    message: `Meta gravada em ${result.weeks} semana(s).`,
    at: Date.now(),
  };
}
