"use client";

import { useState } from "react";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Option = { value: string; label: string };

const WEEKDAYS: Option[] = [
  { value: "1", label: "Segunda" },
  { value: "2", label: "Terça" },
  { value: "3", label: "Quarta" },
  { value: "4", label: "Quinta" },
  { value: "5", label: "Sexta" },
  { value: "6", label: "Sábado" },
  { value: "7", label: "Domingo" },
];

/** HU-EXE-09: dia, hora, facilitador e blocos. A soma dos blocos aparece enquanto se digita e precisa fechar com a duração. */
export function SeriesForm({
  action,
  series,
  teams,
  defaultTeam,
  defaultName,
  members,
  blocks,
}: {
  action: Action;
  series: { id: string; teamId: string; name: string; weekday: number; startTime: string; duration: number; facilitator: string; noteTaker: string } | null;
  teams: Option[];
  defaultTeam: string;
  defaultName: string;
  members: Option[];
  blocks: { type: string; label: string; minutes: number }[];
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  const [minutes, setMinutes] = useState<Record<string, number>>(Object.fromEntries(blocks.map((b) => [b.type, b.minutes])));
  const [duration, setDuration] = useState(series?.duration ?? 90);
  const total = Object.values(minutes).reduce((s, m) => s + (Number.isFinite(m) ? m : 0), 0);
  const ok = total === duration;

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-5">
      {series && <input type="hidden" name="series_id" value={series.id} />}
      <Field id="name" label="Nome" error={f.name}>
        <Input id="name" name="name" defaultValue={series?.name ?? defaultName} maxLength={120} {...invalid(state, "name", "name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="team_id" label="Equipe" error={f.team_id} hint={series ? "A equipe de uma série não muda." : undefined}>
          {series ? (
            <>
              <input type="hidden" name="team_id" value={series.teamId} />
              <NativeSelect id="team_id" defaultValue={series.teamId} disabled>
                {teams.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </NativeSelect>
            </>
          ) : (
            <NativeSelect id="team_id" name="team_id" defaultValue={defaultTeam} {...invalid(state, "team_id", "team_id")}>
              {teams.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field id="weekday" label="Dia da semana" error={f.weekday}>
          <NativeSelect id="weekday" name="weekday" defaultValue={String(series?.weekday ?? 1)}>
            {WEEKDAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="start_time" label="Horário (fuso da empresa)" error={f.start_time}>
          <Input id="start_time" name="start_time" type="time" defaultValue={series?.startTime ?? "09:00"} {...invalid(state, "start_time", "start_time")} />
        </Field>
        <Field id="duration_minutes" label="Duração (minutos)" error={f.duration_minutes}>
          <Input
            id="duration_minutes"
            name="duration_minutes"
            type="number"
            min={30}
            max={180}
            step={5}
            value={Number.isFinite(duration) ? duration : ""}
            onChange={(e) => setDuration(e.target.valueAsNumber)}
            {...invalid(state, "duration_minutes", "duration_minutes")}
          />
        </Field>
        <Field id="facilitator_user_id" label="Quem facilita" error={f.facilitator_user_id}>
          <NativeSelect id="facilitator_user_id" name="facilitator_user_id" defaultValue={series?.facilitator ?? ""} {...invalid(state, "facilitator_user_id", "facilitator_user_id")}>
            <option value="">Escolha</option>
            {members.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="note_taker_user_id" label="Quem anota (opcional)" error={f.note_taker_user_id}>
          <NativeSelect id="note_taker_user_id" name="note_taker_user_id" defaultValue={series?.noteTaker ?? ""}>
            <option value="">Ninguém em especial</option>
            {members.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-2xl border p-5">
        <legend className="px-1 text-sm font-semibold">Blocos da pauta (minutos; 0 tira o bloco)</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {blocks.map((b) => (
            <Field key={b.type} id={`block_${b.type}`} label={b.label} error={f[`block_${b.type}`]}>
              <Input
                id={`block_${b.type}`}
                name={`block_${b.type}`}
                type="number"
                min={0}
                max={180}
                value={Number.isFinite(minutes[b.type]) ? minutes[b.type] : ""}
                onChange={(e) => setMinutes((m) => ({ ...m, [b.type]: e.target.valueAsNumber }))}
              />
            </Field>
          ))}
        </div>
        <p aria-live="polite" className={ok ? "text-sm font-semibold text-status-on-track" : "text-sm font-semibold text-status-off-track"}>
          {ok ? `Os blocos somam ${total} minutos: fecha com a duração.` : `Os blocos somam ${total} de ${Number.isFinite(duration) ? duration : 0} minutos.`}
        </p>
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Salvar série
      </SubmitButton>
    </form>
  );
}
