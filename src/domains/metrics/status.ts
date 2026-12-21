import type { MetricDirection, MetricFormula } from "@/demo/schema";

export type ValueStatus = "on_track" | "at_risk" | "off_track" | "no_data";

/**
 * RN-EXE-013: status de um valor diante da meta, na direção da métrica, com faixa de tolerância.
 * RN-EXE-014: sem meta, devolve null (o valor aparece sem status; o sistema nunca inventa meta).
 */
export function valueStatus(
  value: number | null | undefined,
  target: { target_value: number; tolerance_pct: number } | null | undefined,
  direction: MetricDirection,
): ValueStatus | null {
  if (!target) return null;
  if (value === null || value === undefined) return "no_data";
  const t = target.target_value;
  const band = Math.abs(t) * (target.tolerance_pct / 100);
  if (direction === "higher_is_better") {
    if (value >= t) return "on_track";
    return value >= t - band ? "at_risk" : "off_track";
  }
  if (value <= t) return "on_track";
  return value <= t + band ? "at_risk" : "off_track";
}

/**
 * RN-EXE-012: calcula uma fórmula a partir dos valores dos operandos no mesmo período e sujeito.
 * Operando sem valor ou divisão por zero: valor ausente (null), nunca zero.
 */
export function evaluateFormula(
  formula: MetricFormula,
  operandValues: (number | null | undefined)[],
): number | null {
  if (operandValues.some((v) => v === null || v === undefined)) return null;
  const vals = operandValues as number[];
  let result: number;
  switch (formula.op) {
    case "sum":
      result = vals.reduce((a, b) => a + b, 0);
      break;
    case "difference":
      result = vals.slice(1).reduce((a, b) => a - b, vals[0]);
      break;
    case "product":
      result = vals.reduce((a, b) => a * b, 1);
      break;
    case "ratio":
      if (vals[1] === 0) return null;
      result = vals[0] / vals[1];
      break;
  }
  const value = result * (formula.multiplier ?? 1);
  return Number.isFinite(value) ? Math.round(value * 10_000) / 10_000 : null;
}

/** Profundidade máxima de fórmulas encadeadas (riscos da spec E2). */
export const MAX_FORMULA_DEPTH = 3;

/**
 * HU-EXE-03: detecta ciclo (direto ou indireto) e mede a profundidade de uma fórmula.
 * `formulas` mapeia id da métrica -> operandos (só métricas de fórmula).
 */
export function formulaGraphCheck(
  metricId: string,
  operands: string[],
  formulas: Map<string, string[]>,
): { cycle: boolean; depth: number } {
  const graph = new Map(formulas);
  graph.set(metricId, operands);
  const depthOf = (id: string, path: Set<string>): number => {
    if (path.has(id)) throw new Error("cycle");
    const next = graph.get(id);
    if (!next || next.length === 0) return 0;
    const p = new Set(path).add(id);
    return 1 + Math.max(...next.map((n) => depthOf(n, p)));
  };
  try {
    return { cycle: false, depth: depthOf(metricId, new Set()) };
  } catch {
    return { cycle: true, depth: Infinity };
  }
}
