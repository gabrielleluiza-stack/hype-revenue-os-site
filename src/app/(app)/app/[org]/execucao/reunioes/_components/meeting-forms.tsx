"use client";

import { useEffect, useRef } from "react";
import { ArrowRightLeft, Play } from "lucide-react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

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

function useResetOnSuccess(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return ref;
}

function InlineError({ state }: { state: ActionState }) {
  if (state.status !== "error") return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {state.message}
    </p>
  );
}

/** RN-EXE-040: iniciar. */
export function StartMeetingForm({ action, meetingId }: { action: Action; meetingId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="meeting_id" value={meetingId} />
      <SubmitButton pending={pending} className="self-start">
        <Play aria-hidden />
        Iniciar reunião
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function CancelMeetingForm({ action, meetingId }: { action: Action; meetingId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Cancelar esta reunião</h3>
      <input type="hidden" name="meeting_id" value={meetingId} />
      <Field id="cancel-reason" label="Motivo (opcional)" error={state.fieldErrors?.reason}>
        <Input id="cancel-reason" name="reason" />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Cancelar reunião
      </SubmitButton>
    </form>
  );
}

/** Barra de blocos: quem conduz muda o bloco atual para todos (RN-EXE-042). */
export function BlockBar({
  action,
  meetingId,
  blocks,
  conduct,
}: {
  action: Action;
  meetingId: string;
  blocks: { index: number; label: string; minutes: number; current: boolean }[];
  conduct: boolean;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const items = blocks.map((b) => (
    <li key={b.index}>
      {conduct ? (
        <Button
          type="submit"
          name="block"
          value={String(b.index)}
          variant={b.current ? "default" : "outline"}
          disabled={pending}
          aria-current={b.current ? "step" : undefined}
          className="h-auto flex-col gap-0 px-4 py-2"
        >
          <span>{b.label}</span>
          <span className="text-xs font-normal opacity-80">{b.minutes} min</span>
        </Button>
      ) : (
        <span
          aria-current={b.current ? "step" : undefined}
          className={cn("inline-flex flex-col rounded-full border-2 px-4 py-2 text-sm font-semibold", b.current ? "border-primary bg-primary text-primary-foreground" : "border-transparent bg-secondary")}
        >
          <span>{b.label}</span>
          <span className="text-xs font-normal opacity-80">{b.minutes} min</span>
        </span>
      )}
    </li>
  ));
  return (
    <form action={formAction} onSubmit={onSubmit} aria-label="Blocos da pauta" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <input type="hidden" name="meeting_id" value={meetingId} />
      <ol className="flex w-max gap-2">{items}</ol>
      <InlineError state={state} />
    </form>
  );
}

export function AttendanceForm({ action, meetingId, userId, name, attendance }: { action: Action; meetingId: string; userId: string; name: string; attendance: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const id = `presenca-${userId}`;
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-center justify-between gap-2">
      <input type="hidden" name="meeting_id" value={meetingId} />
      <input type="hidden" name="user_id" value={userId} />
      <label htmlFor={id} className="text-sm font-medium">
        {name}
      </label>
      <span className="flex items-center gap-2">
        <NativeSelect id={id} name="attendance" defaultValue={attendance} className="h-9 w-36 text-sm">
          <option value="present">Presente</option>
          <option value="absent">Ausente</option>
          <option value="excused">Justificada</option>
        </NativeSelect>
        <SubmitButton pending={pending} variant="outline" className="h-9">
          <span aria-hidden>Salvar</span>
          <span className="sr-only">Salvar presença de {name}</span>
        </SubmitButton>
      </span>
      <InlineError state={state} />
    </form>
  );
}

export function AnnouncementForm({ action, meetingId }: { action: Action; meetingId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="meeting_id" value={meetingId} />
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <Field id="kind" label="Tipo" error={state.fieldErrors?.kind}>
          <NativeSelect id="kind" name="kind" defaultValue="team">
            <option value="customer">Cliente</option>
            <option value="team">Equipe</option>
            <option value="general">Geral</option>
          </NativeSelect>
        </Field>
        <Field id="announcement-text" label="Aviso" error={state.fieldErrors?.text}>
          <Input id="announcement-text" name="text" maxLength={500} {...invalid(state, "text", "announcement-text")} />
        </Field>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Registrar aviso
      </SubmitButton>
    </form>
  );
}

export function ConvertAnnouncementButton({ action, announcementId, text }: { action: Action; announcementId: string; text: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="announcement_id" value={announcementId} />
      <Button type="submit" variant="outline" disabled={pending} className="h-9">
        <ArrowRightLeft aria-hidden />
        <span aria-hidden>Virar issue</span>
        <span className="sr-only">Transformar em issue o aviso “{text}”</span>
      </Button>
      <InlineError state={state} />
    </form>
  );
}

/** Bloco de issues: resolver com até 2 tarefas (prazo padrão +7 dias, RN-EXE-043), deixar para a próxima ou descartar. */
export function MeetingIssueActions({
  resolve,
  carryOver,
  drop,
  meetingId,
  issueId,
  title,
  assignees,
  defaultDue,
  today,
}: {
  resolve: Action;
  carryOver: Action;
  drop: Action;
  meetingId: string;
  issueId: string;
  title: string;
  assignees: Option[];
  defaultDue: string;
  today: string;
}) {
  const [rState, rAction, rPending, rSubmit] = useActionForm(resolve);
  const [cState, cAction, cPending, cSubmit] = useActionForm(carryOver);
  const [dState, dAction, dPending, dSubmit] = useActionForm(drop);
  const p = `i-${issueId.slice(-6)}`;
  const f = rState.fieldErrors ?? {};
  return (
    <div className="flex flex-col gap-3">
      <details className="rounded-xl border p-3 [&_summary]:cursor-pointer">
        <summary className="font-semibold">
          Resolver<span className="sr-only"> “{title}”</span>
        </summary>
        <form action={rAction} onSubmit={rSubmit} noValidate className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="issue_id" value={issueId} />
          <input type="hidden" name="meeting_id" value={meetingId} />
          <Field id={`${p}-resolution`} label="Resolução" error={f.resolution}>
            <Textarea id={`${p}-resolution`} name="resolution" rows={2} {...invalid(rState, "resolution", `${p}-resolution`)} />
          </Field>
          {[1, 2].map((n) => (
            <div key={n} className="grid gap-3 rounded-lg bg-secondary/60 p-3 sm:grid-cols-3">
              <Field id={`${p}-t${n}`} label={`Tarefa ${n} (opcional)`} error={f[`task_${n}_title`]}>
                <Input id={`${p}-t${n}`} name={`task_${n}_title`} {...invalid(rState, `task_${n}_title`, `${p}-t${n}`)} />
              </Field>
              <Field id={`${p}-a${n}`} label={`Responsável da tarefa ${n}`} error={f[`task_${n}_assignee_user_id`]}>
                <NativeSelect id={`${p}-a${n}`} name={`task_${n}_assignee_user_id`} defaultValue="" {...invalid(rState, `task_${n}_assignee_user_id`, `${p}-a${n}`)}>
                  <Options options={assignees} placeholder="Escolha" />
                </NativeSelect>
              </Field>
              <Field id={`${p}-d${n}`} label={`Prazo da tarefa ${n}`} error={f[`task_${n}_due_on`]} hint="Em branco: 7 dias.">
                <Input id={`${p}-d${n}`} name={`task_${n}_due_on`} type="date" min={today} placeholder={defaultDue} {...invalid(rState, `task_${n}_due_on`, `${p}-d${n}`)} />
              </Field>
            </div>
          ))}
          <FormMessage state={rState} />
          <SubmitButton pending={rPending} className="self-start">
            Resolver issue
          </SubmitButton>
        </form>
      </details>
      <div className="flex flex-wrap items-start gap-3">
        <form action={cAction} onSubmit={cSubmit} className="flex flex-col gap-1">
          <input type="hidden" name="issue_id" value={issueId} />
          <input type="hidden" name="meeting_id" value={meetingId} />
          <SubmitButton pending={cPending} variant="outline">
            <span aria-hidden>Fica para a próxima</span>
            <span className="sr-only">Deixar “{title}” para a próxima reunião</span>
          </SubmitButton>
          <InlineError state={cState} />
        </form>
        <details className="rounded-xl border p-3 [&_summary]:cursor-pointer">
          <summary className="font-semibold">
            Descartar<span className="sr-only"> “{title}”</span>
          </summary>
          <form action={dAction} onSubmit={dSubmit} noValidate className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="issue_id" value={issueId} />
            <input type="hidden" name="meeting_id" value={meetingId} />
            <Field id={`${p}-reason`} label="Motivo do descarte" error={dState.fieldErrors?.reason}>
              <Input id={`${p}-reason`} name="reason" {...invalid(dState, "reason", `${p}-reason`)} />
            </Field>
            <FormMessage state={dState} />
            <SubmitButton pending={dPending} variant="outline" className="self-start">
              Descartar issue
            </SubmitButton>
          </form>
        </details>
      </div>
    </div>
  );
}

/** Painel lateral: registrar issue sem sair da reunião. */
export function QuickIssueForm({ action, meetingId, teamId }: { action: Action; meetingId: string; teamId: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Registrar issue</h3>
      <input type="hidden" name="meeting_id" value={meetingId} />
      <input type="hidden" name="team_id" value={teamId} />
      <Field id="quick-issue-title" label="Título da issue" error={state.fieldErrors?.title}>
        <Input id="quick-issue-title" name="title" maxLength={200} {...invalid(state, "title", "quick-issue-title")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Registrar issue
      </SubmitButton>
    </form>
  );
}

/** Painel lateral: tarefa da reunião, opcionalmente ligada a uma issue (RN-EXE-043: prazo padrão de 7 dias). */
export function QuickTaskForm({ action, meetingId, assignees, issues, defaultDue, today }: { action: Action; meetingId: string; assignees: Option[]; issues: Option[]; defaultDue: string; today: string }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useResetOnSuccess(state);
  const f = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Nova tarefa</h3>
      <input type="hidden" name="meeting_id" value={meetingId} />
      <Field id="quick-task-title" label="Título da tarefa" error={f.title}>
        <Input id="quick-task-title" name="title" maxLength={200} {...invalid(state, "title", "quick-task-title")} />
      </Field>
      <Field id="quick-task-assignee" label="Responsável" error={f.assignee_user_id}>
        <NativeSelect id="quick-task-assignee" name="assignee_user_id" defaultValue="" {...invalid(state, "assignee_user_id", "quick-task-assignee")}>
          <Options options={assignees} placeholder="Escolha" />
        </NativeSelect>
      </Field>
      <Field id="quick-task-issue" label="Issue (opcional)" error={f.issue_id}>
        <NativeSelect id="quick-task-issue" name="issue_id" defaultValue="">
          <Options options={issues} placeholder="Sem issue" />
        </NativeSelect>
      </Field>
      <Field id="quick-task-due" label="Prazo" error={f.due_on} hint="Padrão: 7 dias.">
        <Input id="quick-task-due" name="due_on" type="date" min={today} defaultValue={defaultDue} {...invalid(state, "due_on", "quick-task-due")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Criar tarefa
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-045: nota de 1 a 10; abaixo de 8, o comentário é pedido (continua opcional). */
export function RatingForm({ action, meetingId, current, comment, commentBelow }: { action: Action; meetingId: string; current: number | null; comment: string | null; commentBelow: number }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="meeting_id" value={meetingId} />
      <Field id="rating" label="Sua nota para a reunião (1 a 10)" error={state.fieldErrors?.rating}>
        <NativeSelect id="rating" name="rating" defaultValue={current ? String(current) : ""} className="w-36" {...invalid(state, "rating", "rating")}>
          <option value="">Escolha</option>
          {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="rating_comment" label="Comentário (opcional)" hint={`Se a nota for menor que ${commentBelow}, conte o que faltou.`} error={state.fieldErrors?.rating_comment}>
        <Textarea id="rating_comment" name="rating_comment" rows={2} defaultValue={comment ?? ""} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="outline" className="self-start">
        Registrar nota
      </SubmitButton>
    </form>
  );
}

/** HU-EXE-11: encerrar com a ata livre; a média e o resumo saem do que foi registrado. */
export function EndMeetingForm({ action, meetingId, notes }: { action: Action; meetingId: string; notes: string | null }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 rounded-2xl border p-5">
      <h3 className="text-lg font-bold">Encerrar</h3>
      <input type="hidden" name="meeting_id" value={meetingId} />
      <Field id="notes" label="Anotações para a ata (opcional)" error={state.fieldErrors?.notes}>
        <Textarea id="notes" name="notes" rows={3} defaultValue={notes ?? ""} />
      </Field>
      <p className="text-sm text-muted-foreground">Ao encerrar, os presentes recebem a ata e a próxima reunião da série é agendada.</p>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Encerrar reunião
      </SubmitButton>
    </form>
  );
}
