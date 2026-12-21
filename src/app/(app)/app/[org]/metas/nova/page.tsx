import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { metricsQueries } from "@/domains/metrics";

import { createMetricAction } from "../actions";
import { MetricForm } from "../_components/metric-forms";

export const metadata: Metadata = { title: "Nova métrica" };

export default async function NovaMetricaPage({
  params,
}: PageProps<"/app/[org]/metas/nova">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const opts = metricsQueries.metricFormOptions(authz);
  if (!opts.canCreate) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/app/${org}/metas`}
        className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar ao catálogo
      </Link>
      <h2 className="text-xl font-bold">Nova métrica</h2>
      <MetricForm
        action={createMetricAction.bind(null, org)}
        values={{
          name: "",
          description: "",
          unit: "count",
          currency: opts.defaultCurrency,
          decimals: 0,
          direction: "higher_is_better",
          rollup: "sum",
          source_type: "manual",
          formula_op: "ratio",
          operand_a: "",
          operand_b: "",
          multiplier: "",
          department_id: "",
          team_id: "",
        }}
        operands={opts.operands}
        departments={opts.departments}
        teams={opts.teams}
        canCompany={opts.canCompany}
        submitLabel="Criar métrica"
      />
    </div>
  );
}
