"use client";

import type { ActionState } from "@/components/forms/action-state";
import { Field, FormMessage, SubmitButton, invalid, useActionForm } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
type Section = { key: string; label: string; example: string };
type Values = Record<string, string>;

/** Uma seção do editor, com o exemplo escrito pela Hype (RN-EXE-062) como orientação. */
function SectionBox({ section, children }: { section: Section; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl border p-5">
      <legend className="px-1 text-lg font-bold">{section.label}</legend>
      <p className="text-sm text-muted-foreground">Exemplo da Hype: {section.example}</p>
      {children}
    </fieldset>
  );
}

/** HU-EXE-14: editor do rascunho por seção. Todas as seções são opcionais (dicionário E2). */
export function PlanDraftForm({
  action,
  sections,
  values,
  goalIds,
  goals,
  limits,
}: {
  action: Action;
  sections: Section[];
  values: Values;
  goalIds: string[];
  goals: { value: string; label: string }[];
  limits: { values: number; items: number; differentiators: number };
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  const s = Object.fromEntries(sections.map((x) => [x.key, x])) as Record<string, Section>;
  const text = (name: string, label: string, opts: { rows?: number; hint?: string } = {}) => (
    <Field id={name} label={label} error={f[name]} hint={opts.hint}>
      <Textarea id={name} name={name} defaultValue={values[name]} rows={opts.rows ?? 2} {...invalid(state, name, name)} />
    </Field>
  );
  const line = (name: string, label: string, type = "text") => (
    <Field id={name} label={label} error={f[name]}>
      <Input id={name} name={name} type={type} defaultValue={values[name]} {...invalid(state, name, name)} />
    </Field>
  );

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-5">
      <SectionBox section={s.purpose}>{text("purpose", "Propósito")}</SectionBox>
      <SectionBox section={s.values}>{text("values", "Valores", { rows: 5, hint: `Até ${limits.values}, um por linha, no formato “Nome: o que significa”.` })}</SectionBox>
      <SectionBox section={s.niche}>{text("niche", "Foco de mercado")}</SectionBox>
      <SectionBox section={s.long_term_goal}>
        {text("long_term_goal_text", "Meta")}
        {line("long_term_goal_date", "Prazo", "date")}
      </SectionBox>
      <SectionBox section={s.three_year_outlook}>
        <div className="grid gap-4 sm:grid-cols-2">
          {line("three_year_date", "Data", "date")}
          {line("three_year_revenue", "Receita")}
          {line("three_year_profit", "Lucro")}
          {line("three_year_measures", "Medidas")}
        </div>
        {text("three_year_items", "Como a empresa estará", { rows: 5, hint: `Até ${limits.items} frases, uma por linha.` })}
      </SectionBox>
      <SectionBox section={s.annual_plan}>
        <div className="grid gap-4 sm:grid-cols-2">
          {line("annual_date", "Data", "date")}
          {line("annual_revenue", "Receita")}
          {line("annual_profit", "Lucro")}
          {line("annual_measures", "Medidas")}
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Objetivos do ano</legend>
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum objetivo aberto. Crie objetivos em Metas para ligá-los aqui.</p>
          ) : (
            goals.map((g) => (
              <label key={g.value} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="annual_goal_ids" value={g.value} defaultChecked={goalIds.includes(g.value)} className="mt-0.5 size-4" />
                {g.label}
              </label>
            ))
          )}
          {f.annual_goal_ids && <p className="text-sm font-medium text-destructive">{f.annual_goal_ids}</p>}
        </fieldset>
      </SectionBox>
      <SectionBox section={s.target_market}>{text("target_market", "Público-alvo")}</SectionBox>
      <SectionBox section={s.differentiators}>{text("differentiators", "Diferenciais", { rows: 4, hint: `Até ${limits.differentiators}, um por linha.` })}</SectionBox>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-fit">
        Salvar rascunho
      </SubmitButton>
    </form>
  );
}

/** RN-EXE-060: publica o último rascunho salvo como nova versão, com nota de mudança. */
export function PublishPlanForm({ action, nextVersion }: { action: Action; nextVersion: number }) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-3 rounded-2xl border-2 p-5">
      <h3 className="text-lg font-bold">Publicar a versão {nextVersion}</h3>
      <p className="text-sm text-muted-foreground">Publica o último rascunho salvo. A versão atual continua no histórico, e todos os membros são avisados.</p>
      <Field id="change_note" label="Nota de mudança" error={f.change_note}>
        <Textarea id="change_note" name="change_note" rows={2} {...invalid(state, "change_note", "change_note")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-fit">
        Publicar versão {nextVersion}
      </SubmitButton>
    </form>
  );
}
