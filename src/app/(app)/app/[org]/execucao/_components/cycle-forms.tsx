"use client";

import type { ActionState } from "@/components/forms/action-state";
import { FormMessage, SubmitButton, useActionForm } from "@/components/forms/form-parts";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function CloseCycleForm({ action, cycleId, cycleName, notDone }: { action: Action; cycleId: string; cycleName: string; notDone: number }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="cycle_id" value={cycleId} />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="copy_not_done" defaultChecked className="mt-1 size-4" />
        Copiar as não concluídas ({notDone}) para o próximo ciclo. As originais continuam como não concluídas.
      </label>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Encerrar {cycleName}
      </SubmitButton>
    </form>
  );
}

export function ActivateCycleForm({ action, cycleId, cycleName }: { action: Action; cycleId: string; cycleName: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="cycle_id" value={cycleId} />
      <SubmitButton pending={pending} className="self-start">Ativar {cycleName}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
