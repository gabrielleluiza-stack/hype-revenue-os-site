"use client";

import { useState } from "react";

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

export type MetricFormValues = {
  metric_id?: string;
  name: string;
  description: string;
  unit: string;
  currency: string;
  decimals: number;
  direction: string;
  rollup: string;
  source_type: string;
  formula_op: string;
  operand_a: string;
  operand_b: string;
  multiplier: string;
  department_id: string;
  team_id: string;
};

const UNITS: Option[] = [
  { value: "count", label: "Quantidade" },
  { value: "currency", label: "Moeda" },
  { value: "percent", label: "Percentual (em pontos: 37,5 = 37,5%)" },
  { value: "duration_minutes", label: "Duração em minutos" },
  { value: "number", label: "Número" },
];
const ROLLUPS: Option[] = [
  { value: "sum", label: "Soma" },
  { value: "avg", label: "Média" },
  { value: "last", label: "Último valor" },
  { value: "max", label: "Maior valor" },
  { value: "min", label: "Menor valor" },
];
const OPS: Option[] = [
  { value: "ratio", label: "Divisão (A ÷ B)" },
  { value: "sum", label: "Soma (A + B)" },
  { value: "difference", label: "Diferença (A − B)" },
  { value: "product", label: "Produto (A × B)" },
];

function Select({
  id,
  name,
  options,
  defaultValue,
  state,
  placeholder,
  onChange,
}: {
  id: string;
  name: string;
  options: Option[];
  defaultValue: string;
  state: ActionState;
  placeholder?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <NativeSelect
      id={id}
      name={name}
      defaultValue={defaultValue}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      {...invalid(state, name, id)}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </NativeSelect>
  );
}

/** HU-EXE-03: criar e editar métrica manual ou de fórmula. RN-EXE-016: a tela avisa o que gera nova versão. */
export function MetricForm({
  action,
  values,
  operands,
  departments,
  teams,
  canCompany,
  submitLabel,
}: {
  action: Action;
  values: MetricFormValues;
  operands: Option[];
  departments: Option[];
  teams: Option[];
  canCompany: boolean;
  submitLabel: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const [source, setSource] = useState(values.source_type);
  const [unit, setUnit] = useState(values.unit);
  const f = state.fieldErrors ?? {};
  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-3xl flex-col gap-5"
    >
      {values.metric_id && (
        <input type="hidden" name="metric_id" value={values.metric_id} />
      )}
      <Field id="name" label="Nome" error={f.name}>
        <Input
          id="name"
          name="name"
          defaultValue={values.name}
          maxLength={80}
          {...invalid(state, "name", "name")}
        />
      </Field>
      <Field
        id="description"
        label="Como medir"
        error={f.description}
        hint="Em palavras: de onde vem o número e quando ele é contado."
      >
        <Textarea
          id="description"
          name="description"
          defaultValue={values.description}
          rows={2}
          {...invalid(state, "description", "description")}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="unit" label="Unidade" error={f.unit}>
          <Select
            id="unit"
            name="unit"
            options={UNITS}
            defaultValue={values.unit}
            state={state}
            onChange={setUnit}
          />
        </Field>
        {unit === "currency" && (
          <Field
            id="currency"
            label="Moeda"
            error={f.currency}
            hint="Código de 3 letras."
          >
            <Input
              id="currency"
              name="currency"
              defaultValue={values.currency}
              maxLength={3}
              {...invalid(state, "currency", "currency")}
            />
          </Field>
        )}
        <Field
          id="decimals"
          label="Casas decimais"
          error={f.decimals}
          hint="Só na exibição."
        >
          <Input
            id="decimals"
            name="decimals"
            type="number"
            min={0}
            max={4}
            defaultValue={values.decimals}
            {...invalid(state, "decimals", "decimals")}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="direction" label="Direção" error={f.direction}>
          <Select
            id="direction"
            name="direction"
            options={[
              { value: "higher_is_better", label: "Quanto maior, melhor" },
              { value: "lower_is_better", label: "Quanto menor, melhor" },
            ]}
            defaultValue={values.direction}
            state={state}
          />
        </Field>
        <Field
          id="rollup"
          label="Agregação para mês e trimestre"
          error={f.rollup}
        >
          <Select
            id="rollup"
            name="rollup"
            options={ROLLUPS}
            defaultValue={values.rollup}
            state={state}
          />
        </Field>
      </div>

      <Field id="source_type" label="Fonte" error={f.source_type}>
        <Select
          id="source_type"
          name="source_type"
          options={[
            { value: "manual", label: "Lançamento manual" },
            { value: "formula", label: "Fórmula sobre outras métricas" },
            { value: "system", label: "Automática do CRM (chega na E3)" },
          ]}
          defaultValue={values.source_type}
          state={state}
          onChange={setSource}
        />
      </Field>

      {source === "formula" && (
        <fieldset className="grid gap-4 rounded-2xl border p-4 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">Fórmula</legend>
          <Field id="formula_op" label="Operação" error={f.formula_op}>
            <Select
              id="formula_op"
              name="formula_op"
              options={OPS}
              defaultValue={values.formula_op || "ratio"}
              state={state}
            />
          </Field>
          <Field
            id="multiplier"
            label="Multiplicar o resultado por"
            error={f.multiplier}
            hint="100 transforma uma divisão em percentual."
          >
            <Input
              id="multiplier"
              name="multiplier"
              inputMode="decimal"
              defaultValue={values.multiplier}
              {...invalid(state, "multiplier", "multiplier")}
            />
          </Field>
          <Field id="operand_a" label="Métrica A" error={f.operand_a}>
            <Select
              id="operand_a"
              name="operand_a"
              options={operands}
              defaultValue={values.operand_a}
              state={state}
              placeholder="Escolha"
            />
          </Field>
          <Field id="operand_b" label="Métrica B" error={f.operand_b}>
            <Select
              id="operand_b"
              name="operand_b"
              options={operands}
              defaultValue={values.operand_b}
              state={state}
              placeholder="Escolha"
            />
          </Field>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            O valor é recalculado sempre que A ou B mudam na mesma semana.
            Divisão por zero deixa a semana sem valor, nunca zero.
          </p>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="department_id"
          label="Departamento responsável"
          error={f.department_id}
          hint={
            canCompany
              ? "Vazio: métrica da empresa."
              : "Escolha departamento ou equipe."
          }
        >
          <Select
            id="department_id"
            name="department_id"
            options={departments}
            defaultValue={values.department_id}
            state={state}
            placeholder={canCompany ? "Empresa (nenhum)" : "Nenhum"}
          />
        </Field>
        <Field id="team_id" label="Equipe responsável" error={f.team_id}>
          <Select
            id="team_id"
            name="team_id"
            options={teams}
            defaultValue={values.team_id}
            state={state}
            placeholder="Nenhuma"
          />
        </Field>
      </div>

      {values.metric_id && (
        <p className="rounded-xl bg-secondary px-4 py-3 text-sm">
          Mudar unidade, direção, agregação, fonte ou fórmula cria uma nova
          versão. Os valores já lançados continuam na versão antiga e o painel
          marca a quebra da série.
        </p>
      )}
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

/** HU-EXE-03: meta semanal por sujeito, num intervalo de semanas. */
export function TargetForm({
  action,
  metricId,
  subjects,
  weeks,
  defaultFrom,
}: {
  action: Action;
  metricId: string;
  subjects: Option[];
  weeks: Option[];
  defaultFrom: string;
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const f = state.fieldErrors ?? {};
  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border p-5"
    >
      <h3 className="text-lg font-bold">Definir meta</h3>
      <input type="hidden" name="metric_id" value={metricId} />
      <Field id="t-subject" label="Para quem" error={f.subject}>
        <Select
          id="t-subject"
          name="subject"
          options={subjects}
          defaultValue=""
          state={state}
          placeholder="Escolha"
        />
      </Field>
      <div className="grid gap-4">
        <Field id="t-from" label="Da semana" error={f.from_period_id}>
          <Select
            id="t-from"
            name="from_period_id"
            options={weeks}
            defaultValue={defaultFrom}
            state={state}
          />
        </Field>
        <Field id="t-to" label="Até a semana" error={f.to_period_id}>
          <Select
            id="t-to"
            name="to_period_id"
            options={weeks}
            defaultValue={weeks.at(-1)?.value ?? ""}
            state={state}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="t-value" label="Meta por semana" error={f.target_value}>
          <Input
            id="t-value"
            name="target_value"
            inputMode="decimal"
            {...invalid(state, "target_value", "t-value")}
          />
        </Field>
        <Field
          id="t-tol"
          label="Faixa de atenção (%)"
          error={f.tolerance_pct}
          hint="Dentro dela, o status é Atenção."
        >
          <Input
            id="t-tol"
            name="tolerance_pct"
            inputMode="decimal"
            defaultValue="10"
            {...invalid(state, "tolerance_pct", "t-tol")}
          />
        </Field>
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="self-start">
        Gravar meta
      </SubmitButton>
    </form>
  );
}
