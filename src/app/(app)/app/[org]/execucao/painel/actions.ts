"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { metricsCommands } from "@/domains/metrics";

/** Server Actions do Painel Semanal de Indicadores. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries())
    if (typeof value === "string") out[key] = value;
  return out;
}

function toState(result: CommandResult<object>, success: string): ActionState {
  return result.ok
    ? { status: "success", message: success, at: Date.now() }
    : {
        status: "error",
        message: result.error,
        fieldErrors: result.fieldErrors,
        at: Date.now(),
      };
}

const revalidate = (slug: string) => {
  revalidatePath(`/app/${slug}/execucao`, "layout");
  revalidatePath(`/app/${slug}/metas`, "layout");
};

export async function enterValueAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.enterValue(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  const extra = result.recalculated
    ? ` ${result.recalculated} fórmula(s) recalculada(s).`
    : "";
  return toState(
    result,
    `${result.corrected ? "Correção registrada; o valor anterior ficou no histórico." : "Valor lançado."}${extra}`,
  );
}

export async function createScorecardAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.createScorecard(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/execucao/painel/montar?painel=${result.id}&criado=1`);
}

export async function addScorecardItemAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.addScorecardItem(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(result, "Linha adicionada ao painel.");
}

export async function removeScorecardItemAction(
  slug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = metricsCommands.removeScorecardItem(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(
    result,
    "Linha retirada do painel. Valores e metas continuam na métrica.",
  );
}
