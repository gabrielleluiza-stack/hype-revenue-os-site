import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { metricsQueries } from "@/domains/metrics";

import { updateMetricAction } from "../../actions";
import { MetricForm } from "../../_components/metric-forms";

export const metadata: Metadata = { title: "Editar métrica" };

export default async function EditarMetricaPage({
  params,
}: PageProps<"/app/[org]/metas/[metricId]/editar">) {
  const { org, metricId } = await params;
  const { authz } = await requireOrgContext(org);
  const detail = metricsQueries.metric(authz, metricId);
  if (!detail || !detail.canEdit || detail.metric.archived) notFound();
  const opts = metricsQueries.metricFormOptions(authz, metricId);
  const m = detail.metric;
  const formula = detail.formula;
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/app/${org}/metas/${metricId}`}
        className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar a {m.name}
      </Link>
      <h2 className="text-xl font-bold">Editar {m.name}</h2>
      <MetricForm
        action={updateMetricAction.bind(null, org)}
        values={{
          metric_id: m.id,
          name: m.name,
          description: m.description ?? "",
          unit: m.unit,
          currency: m.currency ?? opts.defaultCurrency,
          decimals: m.decimals,
          direction: m.direction,
          rollup: m.rollup,
          source_type: m.sourceType,
          formula_op: formula?.op ?? "ratio",
          operand_a: formula?.operands[0] ?? "",
          operand_b: formula?.operands[1] ?? "",
          multiplier: formula?.multiplier ? String(formula.multiplier) : "",
          department_id: detail.departmentId ?? "",
          team_id: detail.teamId ?? "",
        }}
        operands={opts.operands}
        departments={opts.departments}
        teams={opts.teams}
        canCompany={opts.canCompany}
        submitLabel="Salvar métrica"
      />
    </div>
  );
}
