"use client";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";

type Option = { id: string; name: string };

export type PersonFormValues = {
  person_id?: string;
  full_name: string;
  work_email: string;
  job_position_id: string;
  department_id: string;
  manager_person_id: string;
  started_on: string;
  employment_status?: string;
  ended_on?: string;
};

export function PersonForm({
  action,
  options,
  values,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  options: { departments: Option[]; jobPositions: Option[]; managers: Option[] };
  values: PersonFormValues;
  submitLabel: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const editing = Boolean(values.person_id);
  const err = (name: string) => state.fieldErrors?.[name];

  const select = (name: keyof PersonFormValues, label: string, list: Option[], empty: string) => (
    <Field id={name} label={label} error={err(name)}>
      <NativeSelect id={name} name={name} defaultValue={values[name] ?? ""} {...invalid(state, name, name)}>
        <option value="">{empty}</option>
        {list
          .filter((o) => o.id !== values.person_id)
          .map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
      </NativeSelect>
    </Field>
  );

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl border p-6 sm:grid-cols-2">
      {editing && <input type="hidden" name="person_id" value={values.person_id} />}
      <Field id="full_name" label="Nome completo" error={err("full_name")}>
        <Input id="full_name" name="full_name" defaultValue={values.full_name} required autoComplete="off" {...invalid(state, "full_name", "full_name")} />
      </Field>
      <Field id="work_email" label="E-mail de trabalho" error={err("work_email")} hint="Opcional. Use um endereço fictício (.example).">
        <Input id="work_email" name="work_email" type="email" defaultValue={values.work_email} autoComplete="off" {...invalid(state, "work_email", "work_email")} />
      </Field>
      {select("job_position_id", "Cargo", options.jobPositions, "Sem cargo")}
      {select("department_id", "Departamento", options.departments, "Sem departamento")}
      {select("manager_person_id", "Gestor(a)", options.managers, "Sem gestor(a)")}
      <Field id="started_on" label="Início" error={err("started_on")}>
        <Input id="started_on" name="started_on" type="date" defaultValue={values.started_on} {...invalid(state, "started_on", "started_on")} />
      </Field>
      {editing && (
        <>
          <Field id="employment_status" label="Situação" error={err("employment_status")}>
            <NativeSelect id="employment_status" name="employment_status" defaultValue={values.employment_status}>
              <option value="active">Ativa</option>
              <option value="on_leave">Afastada</option>
              <option value="terminated">Desligada</option>
            </NativeSelect>
          </Field>
          <Field id="ended_on" label="Desligamento" error={err("ended_on")} hint="Obrigatório quando a situação é Desligada.">
            <Input id="ended_on" name="ended_on" type="date" defaultValue={values.ended_on} {...invalid(state, "ended_on", "ended_on")} />
          </Field>
        </>
      )}
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pending={pending} className="w-full sm:w-auto sm:self-start">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
