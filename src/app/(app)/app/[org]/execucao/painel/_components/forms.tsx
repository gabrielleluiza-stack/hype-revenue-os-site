"use client";

import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";

import type { ActionState } from "@/components/forms/action-state";
import {
  Field,
  FormMessage,
  SubmitButton,
  invalid,
  useActionForm,
} from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Option = { value: string; label: string };

function useReset(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return ref;
}

/**
 * HU-EXE-05: lançar ou corrigir o valor da semana.
 * Correção (RN-EXE-010) e lançamento antigo (RN-EXE-011) pedem motivo; o campo aparece já explicado.
 */
export function EnterValueForm({
  action,
  itemId,
  periodId,
  correcting,
  backfill,
  unitHint,
}: {
  action: Action;
  itemId: string;
  periodId: string;
  correcting: boolean;
  backfill: boolean;
  unitHint: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const ref = useReset(state);
  const needsReason = correcting || backfill;
  return (
    <form
      ref={ref}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border p-5"
    >
      <h3 className="text-lg font-bold">
        {correcting ? "Corrigir valor" : "Lançar valor"}
      </h3>
      <input type="hidden" name="item_id" value={itemId} />
      <input type="hidden" name="period_id" value={periodId} />
      <Field
        id="value"
        label="Valor"
        error={state.fieldErrors?.value}
        hint={unitHint}
      >
        <Input
          id="value"
          name="value"
          inputMode="decimal"
          autoComplete="off"
          required
          {...invalid(state, "value", "value")}
        />
      </Field>
      {needsReason && (
        <Field
          id="reason"
          label={
            correcting ? "Motivo da correção" : "Motivo do lançamento antigo"
          }
          error={state.fieldErrors?.reason}
          hint={
            correcting
              ? "Obrigatório: o valor atual fica guardado no histórico."
              : "Obrigatório para semanas além das 4 anteriores."
          }
        >
          <Textarea
            id="reason"
            name="reason"
            rows={2}
            required
            {...invalid(state, "reason", "reason")}
          />
        </Field>
      )}
      <Field
        id="note"
        label="Observação (opcional)"
        error={state.fieldErrors?.note}
      >
        <Textarea
          id="note"
          name="note"
          rows={2}
          {...invalid(state, "note", "note")}
        />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        {correcting ? "Registrar correção" : "Lançar valor"}
      </SubmitButton>
    </form>
  );
}

/** Tela 3, estado vazio: criar o painel da equipe (ou da empresa). */
export function CreateScorecardForm({
  action,
  teams,
  canCompany,
}: {
  action: Action;
  teams: Option[];
  canCompany: boolean;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border p-5"
    >
      <h3 className="text-lg font-bold">Novo painel</h3>
      <Field id="sc-name" label="Nome" error={state.fieldErrors?.name}>
        <Input
          id="sc-name"
          name="name"
          placeholder="Painel de Pré-vendas"
          {...invalid(state, "name", "sc-name")}
        />
      </Field>
      <Field
        id="sc-team"
        label="Equipe"
        error={state.fieldErrors?.team_id}
        hint={canCompany ? "Sem equipe, o painel é da empresa." : undefined}
      >
        <NativeSelect
          id="sc-team"
          name="team_id"
          defaultValue={canCompany ? "" : (teams[0]?.value ?? "")}
        >
          {canCompany && <option value="">Empresa (sem equipe)</option>}
          {teams.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Criar painel
      </SubmitButton>
    </form>
  );
}

/** HU-EXE-04: adicionar linha (métrica, sujeito e dono). */
export function AddItemForm({
  action,
  scorecardId,
  metrics,
  subjects,
  owners,
  defaultSubject,
}: {
  action: Action;
  scorecardId: string;
  metrics: Option[];
  subjects: Option[];
  owners: Option[];
  defaultSubject: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border p-5"
    >
      <h3 className="text-lg font-bold">Adicionar linha</h3>
      <input type="hidden" name="scorecard_id" value={scorecardId} />
      <Field
        id="item-metric"
        label="Métrica"
        error={state.fieldErrors?.metric_id}
      >
        <NativeSelect
          id="item-metric"
          name="metric_id"
          defaultValue=""
          {...invalid(state, "metric_id", "item-metric")}
        >
          <option value="" disabled>
            Escolha a métrica
          </option>
          {metrics.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field
        id="item-subject"
        label="Sujeito"
        error={state.fieldErrors?.subject}
        hint="De quem é o número: empresa, departamento, equipe ou pessoa."
      >
        <NativeSelect
          id="item-subject"
          name="subject"
          defaultValue={defaultSubject}
          {...invalid(state, "subject", "item-subject")}
        >
          {subjects.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field
        id="item-owner"
        label="Dono da linha"
        error={state.fieldErrors?.owner_user_id}
        hint="Quem responde pela linha na reunião semanal."
      >
        <NativeSelect
          id="item-owner"
          name="owner_user_id"
          defaultValue=""
          {...invalid(state, "owner_user_id", "item-owner")}
        >
          <option value="" disabled>
            Escolha o dono
          </option>
          {owners.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Adicionar linha
      </SubmitButton>
    </form>
  );
}

/** HU-EXE-04: retirar uma linha do painel. */
export function RemoveItemButton({
  action,
  itemId,
  label,
}: {
  action: Action;
  itemId: string;
  label: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      className="flex flex-col items-end gap-2"
    >
      <input type="hidden" name="item_id" value={itemId} />
      <SubmitButton pending={pending} variant="outline">
        <Trash2 aria-hidden />
        <span className="sr-only">Retirar {label}</span>
        <span aria-hidden>Retirar</span>
      </SubmitButton>
      {state.status === "error" && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
