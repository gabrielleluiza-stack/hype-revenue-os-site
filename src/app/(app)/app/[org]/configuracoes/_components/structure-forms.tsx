"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Option = { id: string; name: string };

/** Limpa o formulário depois de um envio bem-sucedido. */
function useResetOnSuccess(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return ref;
}

export function CreateDepartmentForm({ action, departments }: { action: Action; departments: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Novo departamento</h3>
      <Field id="dep-name" label="Nome" error={state.fieldErrors?.name}>
        <Input id="dep-name" name="name" required {...invalid(state, "name", "dep-name")} />
      </Field>
      <Field id="dep-parent" label="Dentro de" error={state.fieldErrors?.parent_id}>
        <NativeSelect id="dep-parent" name="parent_id" defaultValue="" {...invalid(state, "parent_id", "dep-parent")}>
          <option value="">Nível mais alto</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">Criar departamento</SubmitButton>
    </form>
  );
}

export function CreateTeamForm({ action, departments }: { action: Action; departments: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Nova equipe</h3>
      <Field id="team-name" label="Nome" error={state.fieldErrors?.name}>
        <Input id="team-name" name="name" required {...invalid(state, "name", "team-name")} />
      </Field>
      <Field id="team-dep" label="Departamento" error={state.fieldErrors?.department_id}>
        <NativeSelect id="team-dep" name="department_id" defaultValue="" {...invalid(state, "department_id", "team-dep")}>
          <option value="">Escolha</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">Criar equipe</SubmitButton>
    </form>
  );
}

export function AddMemberForm({ action, teamId, teamName, people }: { action: Action; teamId: string; teamName: string; people: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  const id = `add-${teamId}`;
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <input type="hidden" name="team_id" value={teamId} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field id={id} label={`Incluir em ${teamName}`} error={state.fieldErrors?.person_id} className="flex-1">
          <NativeSelect id={id} name="person_id" defaultValue="" {...invalid(state, "person_id", id)}>
            <option value="">Escolha a pessoa</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <SubmitButton pending={pending} variant="outline">Incluir</SubmitButton>
      </div>
      {state.status === "error" && !state.fieldErrors && <FormMessage state={state} />}
    </form>
  );
}

export function EndMembershipButton({ action, membershipId, personName, teamName }: { action: Action; membershipId: string; personName: string; teamName: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="inline-flex">
      <input type="hidden" name="membership_id" value={membershipId} />
      <Button type="submit" size="icon" variant="ghost" className="size-8" disabled={pending} aria-label={`Retirar ${personName} de ${teamName}`}>
        <X aria-hidden />
      </Button>
      {state.status === "error" && <span role="alert" className="sr-only">{state.message}</span>}
    </form>
  );
}
