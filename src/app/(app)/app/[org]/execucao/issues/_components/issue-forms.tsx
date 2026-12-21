"use client";

import { useEffect, useRef } from "react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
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

/** HU-EXE-08: registrar issue. A prioridade vem da oferta de RN-EXE-024, quando houver. */
export function CreateIssueForm({
  action,
  teams,
  defaultTeam,
  owners,
  priority,
}: {
  action: Action;
  teams: Option[];
  defaultTeam: string;
  owners: Option[];
  priority: { id: string; title: string } | null;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
      {priority && (
        <>
          <input type="hidden" name="priority_id" value={priority.id} />
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm">Ligada à prioridade “{priority.title}”.</p>
        </>
      )}
      <Field id="title" label="Título" error={f.title} hint="O problema em uma frase, sem a solução.">
        <Input id="title" name="title" maxLength={200} {...invalid(state, "title", "title")} />
      </Field>
      <Field id="description" label="Contexto (opcional)" error={f.description}>
        <Textarea id="description" name="description" rows={3} {...invalid(state, "description", "description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="team_id" label="Equipe" error={f.team_id}>
          <NativeSelect id="team_id" name="team_id" defaultValue={defaultTeam} {...invalid(state, "team_id", "team_id")}>
            <Options options={teams} />
          </NativeSelect>
        </Field>
        <Field id="horizon" label="Lista" error={f.horizon}>
          <NativeSelect id="horizon" name="horizon" defaultValue="weekly">
            <option value="weekly">Semanal (reunião da equipe)</option>
            <option value="quarterly">Trimestral (planejamento)</option>
          </NativeSelect>
        </Field>
      </div>
      <Field id="owner_user_id" label="Quem traz o contexto (opcional)" error={f.owner_user_id}>
        <NativeSelect id="owner_user_id" name="owner_user_id" defaultValue="">
          <Options options={owners} placeholder="Ninguém em especial" />
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Registrar issue
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-031: escolher a posição no top 3 (ou tirar). Um controle por linha, acessível pelo teclado. */
export function RankForm({ action, issueId, rank, title }: { action: Action; issueId: string; rank: number | null; title: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="issue_id" value={issueId} />
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`rank-${issueId}`}>
          Posição no top 3 de {title}
        </label>
        <NativeSelect id={`rank-${issueId}`} name="rank" defaultValue={rank ? String(rank) : ""} className="h-9 w-36 text-sm">
          <option value="">Sem posição</option>
          <option value="1">Top 1</option>
          <option value="2">Top 2</option>
          <option value="3">Top 3</option>
        </NativeSelect>
        <SubmitButton pending={pending} variant="outline" className="h-9">
          <span aria-hidden>Salvar</span>
          <span className="sr-only">Salvar posição de {title}</span>
        </SubmitButton>
      </div>
      {state.status === "error" && (
        <p role="alert" className="max-w-xs text-right text-xs font-medium text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}

/** RN-EXE-032: resolver com resolução e até 3 ações, que viram tarefas da issue. */
export function ResolveIssueForm({ action, issueId, assignees, today, slots }: { action: Action; issueId: string; assignees: Option[]; today: string; slots: number }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Resolver</h3>
      <input type="hidden" name="issue_id" value={issueId} />
      <Field id="resolution" label="Resolução" error={f.resolution} hint="O que foi decidido, em 10 a 2.000 caracteres.">
        <Textarea id="resolution" name="resolution" rows={3} {...invalid(state, "resolution", "resolution")} />
      </Field>
      <fieldset className="flex flex-col gap-4">
        <legend className="text-sm font-semibold">Ações (opcional): cada uma vira uma tarefa</legend>
        {Array.from({ length: slots }, (_, i) => i + 1).map((n) => (
          <div key={n} className="grid gap-3 rounded-xl border p-3">
            <Field id={`task_${n}_title`} label={`Ação ${n}`} error={f[`task_${n}_title`]}>
              <Input id={`task_${n}_title`} name={`task_${n}_title`} {...invalid(state, `task_${n}_title`, `task_${n}_title`)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id={`task_${n}_assignee_user_id`} label="Responsável" error={f[`task_${n}_assignee_user_id`]}>
                <NativeSelect id={`task_${n}_assignee_user_id`} name={`task_${n}_assignee_user_id`} defaultValue="" {...invalid(state, `task_${n}_assignee_user_id`, `task_${n}_assignee_user_id`)}>
                  <Options options={assignees} placeholder="Escolha" />
                </NativeSelect>
              </Field>
              <Field id={`task_${n}_due_on`} label="Prazo" error={f[`task_${n}_due_on`]}>
                <Input id={`task_${n}_due_on`} name={`task_${n}_due_on`} type="date" min={today} {...invalid(state, `task_${n}_due_on`, `task_${n}_due_on`)} />
              </Field>
            </div>
          </div>
        ))}
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Resolver issue
      </SubmitButton>
    </form>
  );
}

/** Descartar ou reabrir: os dois pedem motivo. */
export function ReasonForm({ action, issueId, title, label, submit, variant }: { action: Action; issueId: string; title: string; label: string; submit: string; variant?: "outline" | "default" }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  const id = `${submit.toLowerCase().replace(/\W+/g, "-")}-reason`;
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">{title}</h3>
      <input type="hidden" name="issue_id" value={issueId} />
      <Field id={id} label={label} error={state.fieldErrors?.reason}>
        <Textarea id={id} name="reason" rows={2} {...invalid(state, "reason", id)} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant={variant ?? "outline"} className="self-start">
        {submit}
      </SubmitButton>
    </form>
  );
}

/** Mover de lista ou de equipe (RN-EXE-030 e RN-EXE-033). */
export function MoveIssueForm({ action, issueId, teamId, horizon, teams }: { action: Action; issueId: string; teamId: string; horizon: string; teams: Option[] }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Mover</h3>
      <input type="hidden" name="issue_id" value={issueId} />
      <Field id="move-team" label="Equipe" error={state.fieldErrors?.team_id}>
        <NativeSelect id="move-team" name="team_id" defaultValue={teamId} {...invalid(state, "team_id", "move-team")}>
          <Options options={teams} />
        </NativeSelect>
      </Field>
      <Field id="move-horizon" label="Lista" error={state.fieldErrors?.horizon}>
        <NativeSelect id="move-horizon" name="horizon" defaultValue={horizon}>
          <option value="weekly">Semanal</option>
          <option value="quarterly">Trimestral</option>
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Mover issue
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-033, no planejamento: mandar uma issue antiga para a lista trimestral em um clique. */
export function ToQuarterlyButton({ action, issueId, teamId, title }: { action: Action; issueId: string; teamId: string; title: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="issue_id" value={issueId} />
      <input type="hidden" name="team_id" value={teamId} />
      <input type="hidden" name="horizon" value="quarterly" />
      <SubmitButton pending={pending} variant="outline">
        <span aria-hidden>Mover para trimestral</span>
        <span className="sr-only">Mover “{title}” para a lista trimestral</span>
      </SubmitButton>
      {state.status === "error" && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
