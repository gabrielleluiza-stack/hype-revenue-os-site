import { z } from "zod";

import {
  DomainError,
  optionalId,
  parseInput,
  record,
  requirePermission,
} from "@/core/commands";
import { authorize, type AuthzContext } from "@/core/authorization";
import type { MetricDefinitionRow, MetricFormula } from "@/demo/schema";

import { METRICS_EVENTS } from "../events";
import { parseNumberInput, slugify } from "../format";
import { MAX_FORMULA_DEPTH, formulaGraphCheck } from "../status";
import type { MetricsTables } from "../types";

const invalid = (fields: Record<string, string>) =>
  new DomainError("Confira os campos destacados.", fields);

export const metricSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Use de 2 a 80 caracteres.")
      .max(80, "Use de 2 a 80 caracteres."),
    description: z.preprocess(
      optionalId,
      z.string().trim().max(1000, "Até 1.000 caracteres.").optional(),
    ),
    unit: z.enum(
      ["count", "currency", "percent", "duration_minutes", "number"],
      "Escolha a unidade.",
    ),
    currency: z.preprocess(
      optionalId,
      z
        .string()
        .trim()
        .length(3, "Use o código de 3 letras, como BRL.")
        .toUpperCase()
        .optional(),
    ),
    decimals: z.preprocess(
      parseNumberInput,
      z
        .number("Use de 0 a 4.")
        .int("Use de 0 a 4.")
        .min(0, "Use de 0 a 4.")
        .max(4, "Use de 0 a 4.")
        .default(0),
    ),
    direction: z.enum(
      ["higher_is_better", "lower_is_better"],
      "Escolha a direção.",
    ),
    rollup: z.enum(
      ["sum", "avg", "last", "max", "min"],
      "Escolha como agregar.",
    ),
    source_type: z.enum(["manual", "formula", "system"], "Escolha a fonte."),
    formula_op: z.preprocess(
      optionalId,
      z.enum(["ratio", "sum", "difference", "product"]).optional(),
    ),
    operand_a: z.preprocess(optionalId, z.uuid().optional()),
    operand_b: z.preprocess(optionalId, z.uuid().optional()),
    multiplier: z.preprocess(
      parseNumberInput,
      z
        .number("Use um número.")
        .positive("Use um número maior que zero.")
        .optional(),
    ),
    department_id: z.preprocess(optionalId, z.uuid().optional()),
    team_id: z.preprocess(optionalId, z.uuid().optional()),
  })
  .superRefine((v, c) => {
    if (v.source_type === "formula") {
      if (!v.formula_op)
        c.addIssue({
          code: "custom",
          path: ["formula_op"],
          message: "Escolha a operação.",
        });
      if (!v.operand_a)
        c.addIssue({
          code: "custom",
          path: ["operand_a"],
          message: "Escolha a primeira métrica.",
        });
      if (!v.operand_b)
        c.addIssue({
          code: "custom",
          path: ["operand_b"],
          message: "Escolha a segunda métrica.",
        });
    }
    if (v.department_id && v.team_id)
      c.addIssue({
        code: "custom",
        path: ["team_id"],
        message: "Escolha departamento ou equipe, não os dois.",
      });
  });

type MetricInput = z.infer<typeof metricSchema>;

/** Campos que, ao mudar, criam nova versão (RN-EXE-016; dicionário: unidade, direção, agregação, fórmula ou fonte). */
const VERSIONED: (keyof MetricDefinitionRow)[] = [
  "unit",
  "direction",
  "rollup",
  "formula",
  "source_type",
];

const snapshot = (r: MetricDefinitionRow) => ({
  key: r.key,
  name: r.name,
  unit: r.unit,
  currency: r.currency,
  decimals: r.decimals,
  direction: r.direction,
  periodicity: r.periodicity,
  rollup: r.rollup,
  source_type: r.source_type,
  formula: r.formula,
});

/**
 * Valida a definição contra o banco: fonte `system` ainda indisponível (HU-EXE-03), operandos da mesma organização
 * e periodicidade, sem ciclo e com profundidade até 3 (riscos da spec), unidade e moeda.
 */
function resolve(
  tx: MetricsTables,
  ctx: AuthzContext,
  v: MetricInput,
  metricId: string,
  defaultCurrency: string,
) {
  if (v.source_type === "system")
    throw new DomainError(
      "not_available_yet: métricas automáticas chegam com o CRM (E3). Use lançamento manual ou fórmula.",
      {
        source_type:
          "Métricas automáticas ainda não estão disponíveis (not_available_yet).",
      },
    );
  const org = ctx.organizationId;
  let formula: MetricFormula | null = null;
  if (v.source_type === "formula") {
    const operands = [v.operand_a!, v.operand_b!];
    for (const [i, id] of operands.entries()) {
      const op = tx.metric_definitions.find(
        (m) => m.id === id && m.organization_id === org,
      );
      const field = i === 0 ? "operand_a" : "operand_b";
      if (!op) throw invalid({ [field]: "Métrica não encontrada." });
      if (op.archived_at)
        throw invalid({ [field]: "Esta métrica está arquivada." });
      if (op.periodicity !== "week")
        throw invalid({
          [field]: "Os operandos precisam ter a mesma periodicidade.",
        });
    }
    const formulas = new Map(
      tx.metric_definitions
        .filter((m) => m.organization_id === org && m.formula)
        .map((m) => [m.id, m.formula!.operands]),
    );
    const check = formulaGraphCheck(metricId, operands, formulas);
    if (check.cycle)
      throw new DomainError("formula_cycle: a fórmula depende dela mesma.", {
        operand_a:
          "A fórmula não pode depender dela mesma, direta ou indiretamente (formula_cycle).",
      });
    if (check.depth > MAX_FORMULA_DEPTH)
      throw invalid({
        operand_a: `Fórmulas encadeadas podem ter até ${MAX_FORMULA_DEPTH} níveis.`,
      });
    formula = {
      op: v.formula_op!,
      operands,
      ...(v.multiplier && v.multiplier !== 1
        ? { multiplier: v.multiplier }
        : {}),
    };
  }
  if (
    v.department_id &&
    !tx.departments.some(
      (d) => d.id === v.department_id && d.organization_id === org,
    )
  )
    throw invalid({ department_id: "Departamento não encontrado." });
  if (
    v.team_id &&
    !tx.teams.some((t) => t.id === v.team_id && t.organization_id === org)
  )
    throw invalid({ team_id: "Equipe não encontrada." });
  const department_id = v.department_id ?? null;
  const team_id = v.team_id ?? null;
  if (
    !authorize(ctx, "metrics.definition.manage", {
      departmentId: department_id,
      teamId: team_id,
    })
  )
    throw new DomainError(
      department_id || team_id
        ? "Seu papel não cria métricas para esta unidade."
        : "Só quem gerencia métricas da empresa inteira cria métricas sem unidade.",
    );
  return {
    formula,
    department_id,
    team_id,
    currency: v.unit === "currency" ? (v.currency ?? defaultCurrency) : null,
  };
}

/** HU-EXE-03. Cria a definição na versão 1, com cópia imutável em metric_definition_versions. */
export function createMetric(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string } {
  requirePermission(ctx, "metrics.definition.manage");
  const v = parseInput(metricSchema, input);
  const org = tx.organizations.find((o) => o.id === ctx.organizationId)!;
  const id = crypto.randomUUID();
  const r = resolve(tx, ctx, v, id, org.default_currency);

  const base = slugify(v.name) || "metrica";
  let key = base;
  for (
    let n = 2;
    tx.metric_definitions.some(
      (m) => m.organization_id === org.id && m.key === key,
    );
    n++
  )
    key = `${base}-${n}`;

  const stamp = now.toISOString();
  const row: MetricDefinitionRow = {
    id,
    organization_id: org.id,
    key,
    name: v.name,
    description: v.description ?? null,
    unit: v.unit,
    currency: r.currency,
    decimals: v.decimals,
    direction: v.direction,
    periodicity: "week",
    rollup: v.rollup,
    source_type: v.source_type,
    formula: r.formula,
    system_calculator: null,
    system_params: null,
    default_owner_user_id: null,
    version: 1,
    department_id: r.department_id,
    team_id: r.team_id,
    archived_at: null,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.metric_definitions.push(row);
  tx.metric_definition_versions.push({
    id: crypto.randomUUID(),
    organization_id: org.id,
    metric_id: id,
    version: 1,
    snapshot: snapshot(row),
    created_by: ctx.userId,
    created_at: stamp,
  });
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "metric_definitions",
      id,
      before: null,
      after: row,
      event: METRICS_EVENTS.definitionCreated,
      aggregate: "metric_definitions",
      payload: { metric_id: id, key, source_type: row.source_type },
    },
    now,
  );
  return { id };
}

/**
 * Edita a definição. RN-EXE-016: mudar unidade, direção, agregação, fórmula ou fonte cria nova versão;
 * os valores antigos mantêm a versão em que foram lançados.
 */
export function updateMetric(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string; version: number; versioned: boolean } {
  requirePermission(ctx, "metrics.definition.manage");
  const { metric_id, ...rest } = parseInput(
    z.object({ metric_id: z.uuid() }).loose(),
    input,
  );
  const m = tx.metric_definitions.find(
    (x) => x.id === metric_id && x.organization_id === ctx.organizationId,
  );
  if (!m) throw new DomainError("Métrica não encontrada.");
  if (
    !authorize(ctx, "metrics.definition.manage", {
      departmentId: m.department_id,
      teamId: m.team_id,
    })
  )
    throw new DomainError("Seu papel não edita esta métrica.");
  if (m.archived_at) throw new DomainError("Esta métrica está arquivada.");
  const v = parseInput(metricSchema, rest);
  const org = tx.organizations.find((o) => o.id === ctx.organizationId)!;
  const r = resolve(tx, ctx, v, m.id, org.default_currency);

  const before = { ...m };
  Object.assign(m, {
    name: v.name,
    description: v.description ?? null,
    unit: v.unit,
    currency: r.currency,
    decimals: v.decimals,
    direction: v.direction,
    rollup: v.rollup,
    source_type: v.source_type,
    formula: r.formula,
    department_id: r.department_id,
    team_id: r.team_id,
  });
  const versioned = VERSIONED.some(
    (k) => JSON.stringify(before[k]) !== JSON.stringify(m[k]),
  );
  const stamp = now.toISOString();
  if (versioned) {
    m.version = before.version + 1;
    tx.metric_definition_versions.push({
      id: crypto.randomUUID(),
      organization_id: m.organization_id,
      metric_id: m.id,
      version: m.version,
      snapshot: snapshot(m),
      created_by: ctx.userId,
      created_at: stamp,
    });
  }
  m.updated_at = stamp;
  record(
    tx,
    ctx,
    {
      action: "update",
      table: "metric_definitions",
      id: m.id,
      before,
      after: { ...m },
      event: METRICS_EVENTS.definitionUpdated,
      aggregate: "metric_definitions",
      payload: { metric_id: m.id, version: m.version, versioned },
    },
    now,
  );
  return { id: m.id, version: m.version, versioned };
}
