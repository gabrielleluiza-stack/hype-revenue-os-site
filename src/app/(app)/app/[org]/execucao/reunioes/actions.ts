"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/components/forms/action-state";
import type { CommandResult } from "@/core/commands";
import { requireOrgContext } from "@/core/tenant/context";
import { executionCommands } from "@/domains/execution";

/** Server Actions da Reunião Semanal de Gestão. Quem valida, autoriza e grava é o comando do domínio (ADR-003). */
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

type Ctx = Awaited<ReturnType<typeof requireOrgContext>>["authz"];
type Command = (ctx: Ctx, input: unknown) => CommandResult<object>;

async function act(slug: string, formData: FormData, command: Command, success: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(result, success);
}

/** Muda o estado da reunião e volta para ela: o formulário que disparou deixa de existir na tela. */
async function actAndShow(slug: string, formData: FormData, command: Command, done: string): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = command(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/execucao/reunioes/${String(formData.get("meeting_id"))}?feito=${done}`);
}

export async function saveSeriesAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.saveSeries(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/execucao/reunioes?equipe=${String(formData.get("team_id"))}&serie=salva`);
}

export async function startMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.startMeeting, "iniciada");
}

export async function cancelMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.cancelMeeting, "cancelada");
}

export async function endMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return actAndShow(slug, formData, executionCommands.endMeeting, "encerrada");
}

/** Trocar de bloco recarrega a reunião no novo bloco, para quem conduz e (na atualização periódica) para todos. */
export async function setBlockAction(slug: string, _prev: ActionState, formData: FormData) {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.setMeetingBlock(authz, fields(formData));
  if (!result.ok) return toState(result, "");
  revalidate(slug);
  redirect(`/app/${slug}/execucao/reunioes/${String(formData.get("meeting_id"))}`);
}

export async function setAttendanceAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.setAttendance, "Presença atualizada.");
}

export async function addAnnouncementAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.addAnnouncement, "Aviso registrado.");
}

export async function convertAnnouncementAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.convertAnnouncement, "Aviso virou issue da equipe.");
}

export async function carryOverAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.carryOverIssue, "Fica para a próxima reunião.");
}

export async function resolveInMeetingAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { authz } = await requireOrgContext(slug);
  const result = executionCommands.resolveIssue(authz, fields(formData));
  if (result.ok) revalidate(slug);
  return toState(result, result.ok ? `Issue resolvida${result.tasks ? ` e ${result.tasks} tarefa(s) criada(s)` : ""}.` : "");
}

export async function dropInMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.dropIssue, "Issue descartada.");
}

export async function createIssueInMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.createIssue, "Issue registrada na lista da equipe.");
}

export async function createTaskInMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.createTask, "Tarefa criada.");
}

export async function rateMeetingAction(slug: string, _prev: ActionState, formData: FormData) {
  return act(slug, formData, executionCommands.rateMeeting, "Nota registrada.");
}
