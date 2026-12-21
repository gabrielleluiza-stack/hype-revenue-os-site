"use client";

import { useEffect, useRef } from "react";
import { Check, LoaderCircle, X } from "lucide-react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Option = { value: string; label: string };

function Options({ options, placeholder }: { options: Option[]; placeholder?: string }) {
  return (
    <>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </>
  );
}

function InlineError({ state }: { state: ActionState }) {
  if (state.status !== "error") return null;
  return (
    <p role="alert" className="max-w-sm text-right text-xs font-medium text-destructive">
      {state.message}
    </p>
  );
}

/** HU-EXE-12: criar tarefa. Origem vem da issue ou da prioridade, quando a tela foi aberta a partir delas. */
export function CreateTaskForm({
  action,
  assignees,
  defaultAssignee,
  teams,
  defaultTeam,
  today,
  issue,
  priority,
}: {
  action: Action;
  assignees: Option[];
  defaultAssignee: string;
  teams: Option[];
  defaultTeam: string;
  today: string;
  issue: { id: string; title: string } | null;
  priority: { id: string; title: string } | null;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
      {issue && (
        <>
          <input type="hidden" name="issue_id" value={issue.id} />
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm">Ligada à issue “{issue.title}”.</p>
        </>
      )}
      {priority && !issue && (
        <>
          <input type="hidden" name="priority_id" value={priority.id} />
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm">Ligada à prioridade “{priority.title}”.</p>
        </>
      )}
      <Field id="title" label="Título" error={f.title} hint="Comece com um verbo: o que será feito.">
        <Input id="title" name="title" maxLength={200} {...invalid(state, "title", "title")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="assignee_user_id" label="Responsável" error={f.assignee_user_id}>
          <NativeSelect id="assignee_user_id" name="assignee_user_id" defaultValue={defaultAssignee} {...invalid(state, "assignee_user_id", "assignee_user_id")}>
            <Options options={assignees} placeholder="Escolha" />
          </NativeSelect>
        </Field>
        <Field id="due_on" label="Prazo" error={f.due_on}>
          <Input id="due_on" name="due_on" type="date" min={today} defaultValue={today} {...invalid(state, "due_on", "due_on")} />
        </Field>
        <Field id="priority" label="Urgência" error={f.priority}>
          <NativeSelect id="priority" name="priority" defaultValue="normal">
            <option value="low">Baixa</option>
            <option value="normal">Normal</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </NativeSelect>
        </Field>
        <Field id="team_id" label="Equipe (opcional)" error={f.team_id}>
          <NativeSelect id="team_id" name="team_id" defaultValue={defaultTeam} {...invalid(state, "team_id", "team_id")}>
            <Options options={teams} placeholder="Sem equipe" />
          </NativeSelect>
        </Field>
      </div>
      <Field id="description" label="Descrição (opcional)" error={f.description}>
        <Textarea id="description" name="description" rows={3} {...invalid(state, "description", "description")} />
      </Field>
      <Field id="completion_criteria" label="Como saber que terminou (opcional)" error={f.completion_criteria}>
        <Textarea id="completion_criteria" name="completion_criteria" rows={2} {...invalid(state, "completion_criteria", "completion_criteria")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Criar tarefa
      </SubmitButton>
    </form>
  );
}

/** Tela 7: concluir em um clique. O erro de dependência aberta (RN-EXE-051) aparece na linha. */
export function CompleteButton({ action, taskId, title }: { action: Action; taskId: string; title: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="task_id" value={taskId} />
      <input type="hidden" name="status" value="done" />
      <Button type="submit" variant="outline" disabled={pending} className="h-9">
        {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Check aria-hidden />}
        <span aria-hidden>Concluir</span>
        <span className="sr-only">Concluir “{title}”</span>
      </Button>
      <InlineError state={state} />
    </form>
  );
}

const MOVE_LABEL: Record<string, string> = {
  open: "Voltar para aberta",
  in_progress: "Começar",
  blocked: "Marcar bloqueada",
  done: "Concluir",
};

/** Mudanças de status permitidas pela máquina de estados (spec E2, seção 5). */
export function StatusMoves({ action, taskId, moves }: { action: Action; taskId: string; moves: string[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Status</h3>
      <input type="hidden" name="task_id" value={taskId} />
      <div className="flex flex-wrap gap-2">
        {moves.map((m) => (
          <Button key={m} type="submit" name="status" value={m} variant={m === "done" ? "default" : "outline"} disabled={pending}>
            {MOVE_LABEL[m]}
          </Button>
        ))}
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** Cancelar exige motivo (spec E2, seção 5). */
export function CancelTaskForm({ action, taskId }: { action: Action; taskId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Cancelar</h3>
      <input type="hidden" name="task_id" value={taskId} />
      <Field id="canceled_reason" label="Motivo do cancelamento" error={state.fieldErrors?.canceled_reason}>
        <Textarea id="canceled_reason" name="canceled_reason" rows={2} {...invalid(state, "canceled_reason", "canceled_reason")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Cancelar tarefa
      </SubmitButton>
    </form>
  );
}

export function ReopenTaskForm({ action, taskId }: { action: Action; taskId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Reabrir</h3>
      <p className="text-sm text-muted-foreground">A tarefa volta para aberta e perde a data de conclusão.</p>
      <input type="hidden" name="task_id" value={taskId} />
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Reabrir tarefa
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-051: “depende de”. Só tarefas abertas que a pessoa vê. */
export function AddDependencyForm({ action, taskId, options }: { action: Action; taskId: string; options: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="task_id" value={taskId} />
      <Field id="depends_on_task_id" label="Esta tarefa depende de" error={state.fieldErrors?.depends_on_task_id}>
        <NativeSelect id="depends_on_task_id" name="depends_on_task_id" defaultValue="" {...invalid(state, "depends_on_task_id", "depends_on_task_id")}>
          <Options options={options} placeholder="Escolha uma tarefa aberta" />
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Adicionar dependência
      </SubmitButton>
    </form>
  );
}

export function RemoveDependencyButton({ action, taskId, dependsOn, title }: { action: Action; taskId: string; dependsOn: string; title: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="task_id" value={taskId} />
      <input type="hidden" name="depends_on_task_id" value={dependsOn} />
      <Button type="submit" variant="outline" size="icon" disabled={pending} className="size-8">
        <X aria-hidden />
        <span className="sr-only">Remover a dependência de “{title}”</span>
      </Button>
      <InlineError state={state} />
    </form>
  );
}
