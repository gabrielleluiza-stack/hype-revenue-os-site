import type { MetricDefinitionRow } from "@/demo/schema";

type FormatMetric = Pick<MetricDefinitionRow, "unit" | "currency" | "decimals">;

/** Exibe um valor na unidade da métrica, em pt-BR. `decimals` é só exibição (dicionário E2). */
export function formatMetricValue(
  metric: FormatMetric,
  value: number | null | undefined,
  opts: { compact?: boolean } = {},
): string {
  if (value === null || value === undefined) return "—";
  const decimals = metric.decimals ?? 0;
  switch (metric.unit) {
    case "currency":
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: metric.currency ?? "BRL",
        maximumFractionDigits: opts.compact ? 0 : decimals,
        minimumFractionDigits: opts.compact ? 0 : decimals,
        ...(opts.compact ? { notation: "compact" } : {}),
      }).format(value);
    case "percent":
      return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(value)}%`;
    case "duration_minutes":
      return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: decimals }).format(value)} min`;
    default:
      return new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: decimals,
      }).format(value);
  }
}

/** Gera um slug (chave) a partir do nome: minúsculas, sem acentos, palavras separadas por hífen. */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Converte a entrada de formulário em número: aceita "1234.5" (campo numérico) e "1.234,5" (pt-BR). Vazio vira undefined. */
export function parseNumberInput(v: unknown): unknown {
  if (v === "" || v === null || v === undefined) return undefined;
  if (typeof v !== "string") return v;
  const t = v.trim();
  if (t === "") return undefined;
  return Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
}
