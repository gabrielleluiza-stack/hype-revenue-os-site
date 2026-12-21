"use client";

import { useEffect, useRef } from "react";
import { Check, Square } from "lucide-react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

function useReset(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return ref;
}

/** HU-EXE-07: atualização semanal com nota (obrigatória em "fora do rumo", RN-EXE-023). */
export function StatusUpdateForm({ action, priorityId, current }: { action: Action; priorityId: string; current: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useReset(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Atualização da semana</h3>
      <input type="hidden" name="priority_id" value={priorityId} />
      <Field id="status" label="Status" error={state.fieldErrors?.status}>
        <NativeSelect id="status" name="status" defaultValue={current}>
          <option value="on_track">No rumo</option>
          <option value="off_track">Fora do rumo</option>
        </NativeSelect>
      </Field>
      <Field id="note" label="Nota" error={state.fieldErrors?.note} hint="Obrigatória quando está fora do rumo.">
        <Textarea id="note" name="note" rows={3} {...invalid(state, "note", "note")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">Registrar atualização</SubmitButton>
    </form>
  );
}

/** RN-EXE-025: encerrar como concluída, não concluída ou cancelada, sempre com nota. */
export function ClosePriorityForm({ action, priorityId }: { action: Action; priorityId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Encerrar prioridade</h3>
      <input type="hidden" name="priority_id" value={priorityId} />
      <Field id="close-status" label="Resultado" error={state.fieldErrors?.status}>
        <NativeSelect id="close-status" name="status" defaultValue="done">
          <option value="done">Concluída</option>
          <option value="not_done">Não concluída</option>
          <option value="canceled">Cancelada</option>
        </NativeSelect>
      </Field>
      <Field id="close_note" label="Nota de encerramento" error={state.fieldErrors?.close_note}>
        <Textarea id="close_note" name="close_note" rows={2} {...invalid(state, "close_note", "close_note")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Encerrar
      </SubmitButton>
    </form>
  );
}

export function ReopenPriorityForm({ action, priorityId }: { action: Action; priorityId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Reabrir prioridade</h3>
      <input type="hidden" name="priority_id" value={priorityId} />
      <Field id="reason" label="Motivo" error={state.fieldErrors?.reason}>
        <Textarea id="reason" name="reason" rows={2} {...invalid(state, "reason", "reason")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Reabrir
      </SubmitButton>
    </form>
  );
}

export function MilestoneToggle({ action, milestoneId, title, done, enabled }: { action: Action; milestoneId: string; title: string; done: boolean; enabled: boolean }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const Icon = done ? Check : Square;
  if (!enabled) return <Icon className="size-5 shrink-0" aria-label={done ? "feito" : "pendente"} />;
  return (
    <form action={formAction} onSubmit={onSubmit} className="inline-flex">
      <input type="hidden" name="milestone_id" value={milestoneId} />
      <Button type="submit" size="icon" variant="ghost" className="size-8" disabled={pending} aria-pressed={done} aria-label={`${done ? "Desmarcar" : "Marcar como feito"}: ${title}`}>
        <Icon aria-hidden />
      </Button>
      {state.status === "error" && (
        <span role="alert" className="sr-only">
          {state.message}
        </span>
      )}
    </form>
  );
}

export function AddMilestoneForm({ action, priorityId, min, max }: { action: Action; priorityId: string; min: string; max: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useReset(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
      <input type="hidden" name="priority_id" value={priorityId} />
      <Field id="ms-title" label="Novo marco" error={state.fieldErrors?.title}>
        <Input id="ms-title" name="title" {...invalid(state, "title", "ms-title")} />
      </Field>
      <Field id="ms-due" label="Data" error={state.fieldErrors?.due_on}>
        <Input id="ms-due" name="due_on" type="date" min={min} max={max} {...invalid(state, "due_on", "ms-due")} />
      </Field>
      <SubmitButton pending={pending} variant="outline">Incluir marco</SubmitButton>
      {state.status === "error" && !state.fieldErrors && (
        <div className="sm:col-span-3">
          <FormMessage state={state} />
        </div>
      )}
    </form>
  );
}
