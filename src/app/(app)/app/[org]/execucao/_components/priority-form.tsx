"use client";

import { useState } from "react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Option = { id: string; name: string };

export function PriorityForm({
  action,
  options,
  defaultCycleId,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  options: { companyAllowed: boolean; departments: Option[]; teams: Option[]; members: Option[]; cycles: { id: string; name: string; endsOn: string }[] };
  defaultCycleId: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const levels = [
    ...(options.companyAllowed ? [["company", "Empresa"]] : []),
    ...(options.departments.length ? [["department", "Departamento"]] : []),
    ...(options.teams.length ? [["team", "Equipe"], ["individual", "Individual"]] : []),
  ] as [string, string][];
  const [level, setLevel] = useState(levels[0]?.[0] ?? "");
  const err = (k: string) => state.fieldErrors?.[k];

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl border p-6 md:grid-cols-2">
      <Field id="title" label="Título" error={err("title")} className="md:col-span-2" hint="O que precisa ser verdade no fim do trimestre, em poucas palavras.">
        <Input id="title" name="title" required {...invalid(state, "title", "title")} />
      </Field>
      <Field id="success_criteria" label="Critério de sucesso" error={err("success_criteria")} className="md:col-span-2" hint="Como saber, sem discussão, que foi cumprida (10 a 1.000 caracteres).">
        <Textarea id="success_criteria" name="success_criteria" rows={3} required {...invalid(state, "success_criteria", "success_criteria")} />
      </Field>
      <Field id="cycle_id" label="Ciclo" error={err("cycle_id")}>
        <NativeSelect id="cycle_id" name="cycle_id" defaultValue={defaultCycleId}>
          {options.cycles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="owner_user_id" label="Responsável" error={err("owner_user_id")}>
        <NativeSelect id="owner_user_id" name="owner_user_id" defaultValue="" {...invalid(state, "owner_user_id", "owner_user_id")}>
          <option value="">Escolha</option>
          {options.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="level" label="Nível" error={err("level")}>
        <NativeSelect id="level" name="level" value={level} onChange={(e) => setLevel(e.target.value)}>
          {levels.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {level === "department" && (
        <Field id="department_id" label="Departamento" error={err("department_id")}>
          <NativeSelect id="department_id" name="department_id" defaultValue="" {...invalid(state, "department_id", "department_id")}>
            <option value="">Escolha</option>
            {options.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {(level === "team" || level === "individual") && (
        <Field id="team_id" label="Equipe" error={err("team_id")}>
          <NativeSelect id="team_id" name="team_id" defaultValue="" {...invalid(state, "team_id", "team_id")}>
            <option value="">Escolha</option>
            {options.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field id="due_on" label="Prazo" error={err("due_on")} hint="Vazio = fim do ciclo. Não pode passar dele.">
        <Input id="due_on" name="due_on" type="date" {...invalid(state, "due_on", "due_on")} />
      </Field>
      <Field id="description" label="Descrição (opcional)" error={err("description")} className="md:col-span-2">
        <Textarea id="description" name="description" rows={3} />
      </Field>
      <div className="flex flex-col gap-3 md:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-start">Criar prioridade</SubmitButton>
      </div>
    </form>
  );
}
