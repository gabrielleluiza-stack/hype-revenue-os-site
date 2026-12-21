"use client";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Option = { value: string; label: string };

const TYPES: Option[] = [
  { value: "result", label: "Resultado" },
  { value: "activity", label: "Atividade" },
  { value: "quality", label: "Qualidade" },
  { value: "strategic", label: "Estratégico" },
];

/** HU-EXE-13: criar ou editar objetivo, ligado a métrica ou com critério de sucesso, posicionado na árvore. */
export function GoalForm({
  action,
  values,
  units,
  owners,
  parents,
  metrics,
  isNew,
}: {
  action: Action;
  values: Record<string, string>;
  units: Option[];
  owners: Option[];
  parents: Option[];
  metrics: Option[];
  isNew: boolean;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-5">
      {values.goal_id && <input type="hidden" name="goal_id" value={values.goal_id} />}
      <Field id="title" label="Título" error={f.title}>
        <Input id="title" name="title" defaultValue={values.title} maxLength={160} required {...invalid(state, "title", "title")} />
      </Field>
      <Field id="description" label="Descrição (opcional)" error={f.description}>
        <Textarea id="description" name="description" defaultValue={values.description} rows={2} {...invalid(state, "description", "description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="goal_type" label="Tipo" error={f.goal_type}>
          <NativeSelect id="goal_type" name="goal_type" defaultValue={values.goal_type} {...invalid(state, "goal_type", "goal_type")}>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="unit" label="Unidade" error={f.unit}>
          <NativeSelect id="unit" name="unit" defaultValue={values.unit} {...invalid(state, "unit", "unit")}>
            {units.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="owner_user_id" label="Responsável" error={f.owner_user_id}>
          <NativeSelect id="owner_user_id" name="owner_user_id" defaultValue={values.owner_user_id} {...invalid(state, "owner_user_id", "owner_user_id")}>
            {owners.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="parent_goal_id" label="Objetivo pai" error={f.parent_goal_id} hint="A árvore vai até 5 níveis.">
          <NativeSelect id="parent_goal_id" name="parent_goal_id" defaultValue={values.parent_goal_id} {...invalid(state, "parent_goal_id", "parent_goal_id")}>
            <option value="">Nenhum (objetivo de topo)</option>
            {parents.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="starts_on" label="Início" error={f.starts_on}>
          <Input id="starts_on" name="starts_on" type="date" defaultValue={values.starts_on} {...invalid(state, "starts_on", "starts_on")} />
        </Field>
        <Field id="ends_on" label="Fim" error={f.ends_on}>
          <Input id="ends_on" name="ends_on" type="date" defaultValue={values.ends_on} {...invalid(state, "ends_on", "ends_on")} />
        </Field>
      </div>
      <Field id="metric_id" label="Métrica (opcional)" error={f.metric_id} hint="Com métrica, o status vem da meta do período final. O sujeito é a unidade do objetivo.">
        <NativeSelect id="metric_id" name="metric_id" defaultValue={values.metric_id} {...invalid(state, "metric_id", "metric_id")}>
          <option value="">Sem métrica</option>
          {metrics.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="success_criteria" label="Critério de sucesso" error={f.success_criteria} hint="Obrigatório sem métrica: como saber, no fim, que foi atingido.">
        <Textarea id="success_criteria" name="success_criteria" defaultValue={values.success_criteria} rows={3} {...invalid(state, "success_criteria", "success_criteria")} />
      </Field>
      {isNew && (
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="activate" className="size-4" />
          Ativar já (sem marcar, fica como rascunho)
        </label>
      )}
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-fit">
        {isNew ? "Criar objetivo" : "Salvar objetivo"}
      </SubmitButton>
    </form>
  );
}

export function ActivateGoalForm({ action, goalId }: { action: Action; goalId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="goal_id" value={goalId} />
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-fit">
        Ativar objetivo
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-027: fechar é decisão humana, com motivo. */
export function CloseGoalForm({ action, goalId }: { action: Action; goalId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="goal_id" value={goalId} />
      <Field id="close-status" label="Como fecha" error={f.status}>
        <NativeSelect id="close-status" name="status" defaultValue="achieved">
          <option value="achieved">Atingido</option>
          <option value="not_achieved">Não atingido</option>
          <option value="canceled">Cancelado</option>
        </NativeSelect>
      </Field>
      <Field id="status_reason" label="Motivo" error={f.status_reason}>
        <Textarea id="status_reason" name="status_reason" rows={2} {...invalid(state, "status_reason", "status_reason")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="w-fit">
        Fechar objetivo
      </SubmitButton>
    </form>
  );
}

export function ReopenGoalForm({ action, goalId }: { action: Action; goalId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="goal_id" value={goalId} />
      <Field id="reopen-reason" label="Motivo para reabrir" error={f.reason}>
        <Textarea id="reopen-reason" name="reason" rows={2} {...invalid(state, "reason", "reopen-reason")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="w-fit">
        Reabrir objetivo
      </SubmitButton>
    </form>
  );
}

export function LinkPriorityForm({ action, goalId, options }: { action: Action; goalId: string; options: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="goal_id" value={goalId} />
      <Field id="priority_id" label="Ligar uma prioridade" error={f.priority_id} hint="Uma prioridade fica ligada a um objetivo por vez.">
        <NativeSelect id="priority_id" name="priority_id" defaultValue="" {...invalid(state, "priority_id", "priority_id")}>
          <option value="" disabled>
            Escolha a prioridade
          </option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="w-fit">
        Ligar prioridade
      </SubmitButton>
    </form>
  );
}

export function UnlinkPriorityButton({ action, goalId, priorityId, title }: { action: Action; goalId: string; priorityId: string; title: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="goal_id" value={goalId} />
      <input type="hidden" name="priority_id" value={priorityId} />
      <input type="hidden" name="unlink" value="1" />
      <SubmitButton pending={pending} variant="outline" className="h-8 px-3 text-xs">
        Desligar<span className="sr-only"> a prioridade {title}</span>
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
